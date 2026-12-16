import { GuNodeApp } from '@guardian/cdk';
import { AccessScope } from '@guardian/cdk/lib/constants';
import {
	GuDistributionBucketParameter,
	GuStack,
	type GuStackProps,
	GuStringParameter,
} from '@guardian/cdk/lib/constructs/core';
import { GuCname } from '@guardian/cdk/lib/constructs/dns';
import { GuDeveloperPolicyExperimental } from '@guardian/cdk/lib/experimental/constructs/iam/policies';
import { GuHttpsEgressSecurityGroup } from '@guardian/cdk/lib/constructs/ec2';
import {
	type App,
	aws_ses,
	Duration,
	Lazy,
	SecretValue,
	Tags,
} from 'aws-cdk-lib';
import {
	InstanceClass,
	InstanceSize,
	InstanceType,
	UserData,
} from 'aws-cdk-lib/aws-ec2';
import {
	ApplicationListenerRule,
	ListenerAction,
	ListenerCondition,
	UnauthenticatedAction,
} from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import {
	ParameterDataType,
	ParameterTier,
	StringParameter,
} from 'aws-cdk-lib/aws-ssm';
import { Effect, PolicyStatement } from 'aws-cdk-lib/aws-iam';
import { GuPolicy } from '@guardian/cdk/lib/constructs/iam';
import { GuS3Bucket } from '@guardian/cdk/lib/constructs/s3';
import { EmailIdentity } from 'aws-cdk-lib/aws-ses';

export interface NewslettersToolProps extends GuStackProps {
	domainNameTool: string;
	domainNameApi: string;
}

export class NewslettersTool extends GuStack {
	constructor(scope: App, id: string, props: NewslettersToolProps) {
		super(scope, id, props);

		this.setUpNodeEc2(props);
	}

	/**
	 * Generates user data for startup of EC2 instance
	 * User data is a set of instructions to supply to the instance at launch
	 * @see https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/user-data.html
	 */
	private getUserData = (
		app: string,
		bucketName: string,
		readOnly: boolean,
		enableEmailService: string,
		authentication?: { albArn: string; clientId: string },
	) => {
		// Fetches distribution S3 bucket name from account
		const distributionBucketParameter =
			GuDistributionBucketParameter.getInstance(this);

		const userData = UserData.forLinux();
		const userDataCommand = [
			'set -e', // Exits immediately if something returns a non-zero status (errors)
			'set +x', // Prevents shell from printing statements before execution
			`aws s3 cp s3://${distributionBucketParameter.valueAsString}/${this.stack}/${this.stage}/${app}/${app}.zip /tmp`, // copies zipped file from s3
			`mkdir -p /opt/${app}`, // make more permanent directory for app to be unzipped into
			`unzip /tmp/${app}.zip -d /opt/${app}`, // unzip the downloaded zip from /tmp into directory in /opt instead
			`chown -R ubuntu /opt/${app}`, // change ownership of the copied files to ubuntu user
			`# write out systemd file
cat >/etc/systemd/system/newsletters-api.service <<EOL
[Unit]
Description=${app}
After=network.target
[Service]
WorkingDirectory=/opt/${app}
Type=simple
User=ubuntu
StandardError=journal
StandardOutput=journal
ExecStart=/usr/bin/node /opt/${app}/dist/apps/newsletters-api/index.cjs
Restart=on-failure
Environment=STAGE=${this.stage}
Environment=STACK=${this.stack}
Environment=APP=${app}
Environment=NODE_ENV=production
Environment=TRUST_ALB_PROXY=true
Environment=NEWSLETTERS_API_READ=${readOnly ? 'true' : 'false'}
Environment=NEWSLETTERS_API_READ_WRITE=${readOnly ? 'false' : 'true'}
Environment=NEWSLETTERS_UI_SERVE=${readOnly ? 'false' : 'true'}
Environment=NEWSLETTER_BUCKET_NAME=${bucketName}
Environment=USE_IN_MEMORY_STORAGE=false
Environment=ENABLE_JWT_VERIFICATION=true
Environment=ENABLE_DYNAMIC_IMAGE_SIGNING=${readOnly ? 'true' : 'false'}
Environment=ENABLE_EMAIL_SERVICE=${enableEmailService}
${
	authentication
		? `Environment=ALB_ARN=${authentication.albArn}
Environment=GOOGLE_CLIENT_ID=${authentication.clientId}`
		: ''
}
[Install]
WantedBy=multi-user.target
EOL`,
			`systemctl enable newsletters-api`, // enable the service
			`systemctl start newsletters-api`, // start the service
		].join('\n');
		userData.addCommands(userDataCommand);

		return userData;
	};

	private setUpNodeEc2 = (props: NewslettersToolProps) => {
		const { domainNameTool, domainNameApi } = props;
		const toolAppName = 'newsletters-tool';
		const apiAppName = 'newsletters-api';
		const s3BucketSSMParameterId = 's3BucketName';

		// To avoid exposing the bucket name publicly, fetches the bucket name from SSM (parameter store).

		const bucketSSMParameterName = NewslettersTool.getSSMParameterName(
			this.stage,
			this.stack,
			apiAppName,
			s3BucketSSMParameterId,
		);
		const bucketName = StringParameter.valueForStringParameter(
			this,
			bucketSSMParameterName,
		);

		const enableEmailSSMParameterName = `/${this.stage}/${this.stack}/${toolAppName}/enableEmailService`;
		const enableEmailService = StringParameter.valueForStringParameter(
			this,
			enableEmailSSMParameterName,
		);

		const permissionsCacheBucketName = 'permissions-cache';

		const dataStorageBucket = new GuS3Bucket(this, 'DataBucket', {
			bucketName,
			app: toolAppName,
			versioned: true,
		});

		Tags.of(dataStorageBucket).add('Name', bucketName);

		const sesVerifiedIdentity = new EmailIdentity(this, 'EmailIdentity', {
			identity: aws_ses.Identity.domain(domainNameTool),
		});

		sesVerifiedIdentity.dkimRecords.forEach(({ name, value }, index) => {
			new GuCname(this, `EmailIdentityDkim${index}`, {
				app: toolAppName,
				domainName: name,
				resourceRecord: value,
				ttl: Duration.hours(1),
			});
		});

		const s3AccessPolicy = new GuPolicy(this, `s3-access-policy`, {
			policyName: 'readWriteAccessToDataBucket',
			statements: [
				NewslettersTool.readWriteDataStorageBucketPolicy(
					dataStorageBucket.bucketArn,
				),
			],
		});

		// The read-only API must not be able to modify or delete newsletter data.
		const s3ReadOnlyAccessPolicy = new GuPolicy(this, `s3-read-only-policy`, {
			policyName: 'readOnlyAccessToDataBucket',
			statements: [
				NewslettersTool.readOnlyDataStorageBucketPolicy(
					dataStorageBucket.bucketArn,
				),
			],
		});

		const permissionsCacheAccessPolicy = new GuPolicy(
			this,
			`permissions-cache-access-policy`,
			{
				policyName: 'readAccessToPermissionsCache',
				statements: [
					NewslettersTool.readAccessToPermissionsCachePolicy(
						permissionsCacheBucketName,
						this.stage,
					),
				],
			},
		);

		const sendEmailPolicy = new GuPolicy(this, `send-email-policy`, {
			policyName: 'sendEmailPolicy',
			statements: [
				new PolicyStatement({
					effect: Effect.ALLOW,
					actions: ['ses:SendEmail'],
					resources: [
						`arn:aws:ses:${this.region}:${this.account}:identity/${sesVerifiedIdentity.emailIdentityName}`,
					],
				}),
			],
		});

		/**
		 * API keys needed for communicating with email-rendering api are stored in secrets-manager.
		 */
		const emailRenderingApiKeyPolicy = new GuPolicy(
			this,
			'email-rendering-api-key-policy',
			{
				policyName: 'readEmailRenderingApiKey',
				statements: [
					NewslettersTool.readEmailRenderingApiKeyPolicy(
						this.region,
						this.account,
						this.stage,
					),
				],
			},
		);

		const clientId = new GuStringParameter(this, 'Google Client ID', {
			description: 'Google OAuth client ID',
			default: `/${this.stage}/${this.stack}/${toolAppName}/googleClientId`,
			fromSSM: true,
		});

		const alarmsTopicName = 'newsletters-alerts';
		/** Sets up Node app to be run in EC2 */
		const ec2AppTool = new GuNodeApp(this, {
			access: { scope: AccessScope.PUBLIC },
			certificateProps: { domainName: domainNameTool },
			monitoringConfiguration: {
				http5xxAlarm: {
					tolerated5xxPercentage: 20, // Scale threshold to 20%
					numberOfMinutesAboveThresholdBeforeAlarm: 25, // Evaluates a 25-minute window
				},
				snsTopicName: alarmsTopicName,
				unhealthyInstancesAlarm: true,
			},
			instanceType: InstanceType.of(InstanceClass.T4G, InstanceSize.MICRO),
			instanceMetricGranularity: '5Minute',
			// Minimum of 1 EC2 instance running at a time. If one fails, scales up to 2 before dropping back to 1 again
			scaling: { minimumInstances: 1, maximumInstances: 2 },
			// Instructions to set up the environment in the instance
			userData: this.getUserData(
				toolAppName,
				bucketName,
				false,
				enableEmailService,
				{
					albArn: Lazy.string({
						produce: (): string => ec2AppTool.loadBalancer.loadBalancerArn,
					}),
					clientId: clientId.valueAsString,
				},
			),
			roleConfiguration: {
				additionalPolicies: [
					s3AccessPolicy,
					sendEmailPolicy,
					permissionsCacheAccessPolicy,
					emailRenderingApiKeyPolicy,
				],
			},
			app: toolAppName,
			applicationLogging: {
				enabled: true,
				systemdUnitName: 'newsletters-api',
			},
		});

		// This parameter is consumed by https://github.com/guardian/waf.
		new StringParameter(this, 'ToolAlbSsmParam', {
			parameterName: `/infosec/waf/services/${this.stage}/${toolAppName}-alb-arn`,
			description: `The ARN of the ALB for ${toolAppName}-${this.stage}. This parameter is created via CDK.`,
			simpleName: false,
			stringValue: ec2AppTool.loadBalancer.loadBalancerArn,
			tier: ParameterTier.STANDARD,
			dataType: ParameterDataType.TEXT,
		});

		const ec2AppApi = new GuNodeApp(this, {
			access: { scope: AccessScope.PUBLIC },
			certificateProps: { domainName: domainNameApi },
			monitoringConfiguration: {
				http5xxAlarm: {
					tolerated5xxPercentage: 20, // Scale threshold to 20%
					numberOfMinutesAboveThresholdBeforeAlarm: 25, // Evaluates a 25-minute window
				},
				snsTopicName: alarmsTopicName,
				unhealthyInstancesAlarm: true,
			},
			instanceType: InstanceType.of(InstanceClass.T4G, InstanceSize.MICRO),
			instanceMetricGranularity: '5Minute',
			scaling: { minimumInstances: 1, maximumInstances: 2 },
			userData: this.getUserData(apiAppName, bucketName, true, 'false'),
			roleConfiguration: {
				additionalPolicies: [
					s3ReadOnlyAccessPolicy,
					emailRenderingApiKeyPolicy,
				],
			},
			app: apiAppName,
			applicationLogging: {
				enabled: true,
				systemdUnitName: 'newsletters-api',
			},
		});

		// This parameter is consumed by https://github.com/guardian/waf.
		new StringParameter(this, 'ApiAlbSsmParam', {
			parameterName: `/infosec/waf/services/${this.stage}/${apiAppName}-alb-arn`,
			description: `The ARN of the ALB for ${apiAppName}-${this.stage}. This parameter is created via CDK.`,
			simpleName: false,
			stringValue: ec2AppApi.loadBalancer.loadBalancerArn,
			tier: ParameterTier.STANDARD,
			dataType: ParameterDataType.TEXT,
		});

		const legacyReadOnlyEndpointApiKeyParam = `/${this.stage}/${this.stack}/${apiAppName}/readOnlyEndpointApiKey`;
		const legacyReadOnlyEndpointApiKey =
			StringParameter.valueForStringParameter(
				this,
				legacyReadOnlyEndpointApiKeyParam,
			);

		const primaryReadOnlyEndpointApiKey = SecretValue.secretsManager(
			`${this.stage}/newsletters/${apiAppName}/readOnlyEndpointApiKey`,
		).unsafeUnwrap();

		new ApplicationListenerRule(this, 'ReadOnlyApiHeaderRule', {
			listener: ec2AppApi.listener,
			priority: 1,
			conditions: [
				ListenerCondition.httpHeader('X-Gu-API-Key', [
					legacyReadOnlyEndpointApiKey,
					primaryReadOnlyEndpointApiKey,
				]),
			],
			targetGroups: [ec2AppApi.targetGroup],
		});
		new ApplicationListenerRule(this, 'BlockRequests', {
			listener: ec2AppApi.listener,
			priority: 2,
			conditions: [ListenerCondition.pathPatterns(['*'])],
			action: ListenerAction.fixedResponse(403, {
				contentType: 'application/json',
				messageBody:
					'{"error": "You are not authorised to access this endpoint"}',
			}),
		});

		/** Security group to allow load balancer to egress to 443 for OIDC flow using Google auth */
		const lbEgressSecurityGroup = new GuHttpsEgressSecurityGroup(
			this,
			'IdP Access',
			{ app: toolAppName, vpc: ec2AppTool.vpc },
		);

		/** Add security group to EC2 load balancer */
		ec2AppTool.loadBalancer.addSecurityGroup(lbEgressSecurityGroup);

		/** Add Google authentication layer to the EC2 load balancer */
		ec2AppTool.listener.addAction('Google Auth', {
			action: ListenerAction.authenticateOidc({
				authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
				issuer: 'https://accounts.google.com',
				scope: 'openid email profile',
				authenticationRequestExtraParams: { hd: 'guardian.co.uk' },
				onUnauthenticatedRequest: UnauthenticatedAction.AUTHENTICATE,
				tokenEndpoint: 'https://oauth2.googleapis.com/token',
				userInfoEndpoint: 'https://openidconnect.googleapis.com/v1/userinfo',
				clientId: clientId.valueAsString,
				clientSecret: SecretValue.secretsManager(
					`/${this.stage}/deploy/newsletters/clientSecret`,
				),
				next: ListenerAction.forward([ec2AppTool.targetGroup]),
			}),
		});

		/**
		 * Sets up CNAME record for domainName specified
		 * @see https://en.wikipedia.org/wiki/CNAME_record
		 */
		new GuCname(this, 'CNAME', {
			app: toolAppName,
			domainName: domainNameTool,
			ttl: Duration.hours(1),
			resourceRecord: ec2AppTool.loadBalancer.loadBalancerDnsName,
		});
		new GuCname(this, 'NewslettersAPICname', {
			app: apiAppName,
			domainName: domainNameApi,
			ttl: Duration.hours(1),
			resourceRecord: ec2AppApi.loadBalancer.loadBalancerDnsName,
		});

		// We deploy two instances of the dev policy:
		//  The 'PROD' instance is for general use.
		//  The 'DEV' instance is for iterating on the policy itself
		// 'TEST' is included so the snapshot test covers this policy.
		if (['CODE', 'PROD', 'TEST'].includes(this.stage)) {
			// Use 'DEV' stage AWS resources for local development.
			const devBucketSSMParameterName = NewslettersTool.getSSMParameterName(
				'DEV',
				this.stack,
				apiAppName,
				s3BucketSSMParameterId,
			);
			const devBucketName = StringParameter.valueForStringParameter(
				this,
				devBucketSSMParameterName,
			);

			const friendlyName =
				'Run Newsletters tool locally' +
				(this.stage === 'PROD'
					? ''
					: ` ${this.stage} (for testing the policy)`);

			new GuDeveloperPolicyExperimental(this, 'NewslettersToolLocalRunPolicy', {
				grantId: 'run-newsletters-tool-locally',
				friendlyName: friendlyName,
				// Necessary for access to dataStorageBucket.
				// We cannot enumerate all objects in the bucket, so use a wildcard arn instead, which the policy checks do not allow.
				withoutPolicyChecks: true,
				statements: [
					// Read SSM 'bucketName' parameter
					NewslettersTool.getSSMParameterPolicy(
						`arn:aws:ssm:${this.region}:${this.account}:parameter${devBucketSSMParameterName}`,
					),
					// R/W access to storage for newsletters data.
					NewslettersTool.readWriteDataStorageBucketPolicy(
						`arn:aws:s3:::${devBucketName}`,
					),
					// Read access to permissions cache (for guardian/permissions app integration)
					NewslettersTool.readAccessToPermissionsCachePolicy(
						permissionsCacheBucketName,
						'LOCAL', // The 'DEV' instance is called 'LOCAL'
					),
					// Local runs use the CODE email-rendering API key.
					NewslettersTool.readEmailRenderingApiKeyPolicy(
						this.region,
						this.account,
						'CODE',
					),
				],
			});
		}
	};

	static getSSMParameterName(
		stage: string,
		stack: string,
		appName: string,
		parameterId: string,
	) {
		return `/${stage}/${stack}/${appName}/${parameterId}`;
	}

	static getSSMParameterPolicy(parameterArn: string) {
		return new PolicyStatement({
			effect: Effect.ALLOW,
			actions: ['ssm:GetParameter'],
			resources: [parameterArn],
		});
	}

	static readEmailRenderingApiKeyPolicy(
		region: string,
		account: string,
		secretStage: string,
	) {
		return new PolicyStatement({
			effect: Effect.ALLOW,
			actions: ['secretsmanager:GetSecretValue'],
			// Secrets Manager appends a random suffix to the secret's ARN.
			resources: [
				`arn:aws:secretsmanager:${region}:${account}:secret:${secretStage}/newsletters/email-rendering/api-keys/internal-*`,
			],
		});
	}

	static readOnlyDataStorageBucketPolicy(bucketArn: string) {
		return new PolicyStatement({
			sid: 'readDataStorageBucketPolicy',
			effect: Effect.ALLOW,
			actions: ['s3:GetObject', 's3:GetObjectVersion', 's3:ListBucket'],
			resources: [`${bucketArn}/*`, `${bucketArn}`],
		});
	}

	static readWriteDataStorageBucketPolicy(bucketArn: string) {
		return new PolicyStatement({
			sid: 'writeToDataStorageBucketPolicy',
			effect: Effect.ALLOW,
			actions: [
				's3:PutObject',
				's3:GetObject',
				's3:GetObjectVersion',
				's3:DeleteObject',
				's3:ListBucket',
			],
			resources: [`${bucketArn}/*`, `${bucketArn}`],
		});
	}

	static readAccessToPermissionsCachePolicy(bucketName: string, stage: string) {
		return new PolicyStatement({
			sid: 'readPermissionsCachePolicy',
			effect: Effect.ALLOW,
			actions: ['s3:GetObject'],
			resources: [`arn:aws:s3:::${bucketName}/${stage}/permissions.json`],
		});
	}
}
