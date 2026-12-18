targetScope = 'resourceGroup'

@description('Globally unique Linux Function App name for the Test environment.')
@minLength(2)
@maxLength(60)
param functionAppName string

@description('Globally unique Storage Account name: 3-24 lowercase letters and digits.')
@minLength(3)
@maxLength(24)
param storageAccountName string

@description('Name for the Linux Consumption hosting plan.')
param hostingPlanName string

@description('Name of the existing Cosmos DB account used by the Test environment. This template does not modify that account.')
param cosmosAccountName string = 'campusloanmanager-cb06-cosmos'

@description('Resource group containing the existing Cosmos DB account.')
param cosmosResourceGroupName string = resourceGroup().name

@description('Cosmos DB database used by the reservations service.')
param cosmosDatabaseId string = 'reservations-test-db'

@description('Cosmos DB container used by the reservations service. Its partition key must be /id.')
param cosmosContainerId string = 'reservations'

@description('Azure region for the Function App, hosting plan, and storage account.')
param location string = resourceGroup().location

@description('Auth0 issuer URL used to validate reservation API access tokens.')
param auth0Issuer string

@description('Auth0 API audience for the reservation and Devices Service APIs.')
param auth0Audience string

@description('Namespaced custom JWT claim containing Student and Staff role names.')
param auth0RolesClaim string

@description('Auth0 machine-to-machine application client ID used to read inventory availability.')
param auth0DevicesClientId string

@description('Auth0 machine-to-machine application client secret used to read inventory availability.')
@secure()
param auth0DevicesClientSecret string

@description('Devices API scope granted to the reservation service machine-to-machine application.')
param devicesApiScope string = 'read:availability'

@description('Base URL of the Devices Service Functions API, ending in /api.')
param devicesBaseUrl string

resource cosmosAccount 'Microsoft.DocumentDB/databaseAccounts@2024-05-15' existing = {
	name: cosmosAccountName
	scope: resourceGroup(cosmosResourceGroupName)
}

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
	name: storageAccountName
	location: location
	kind: 'StorageV2'
	sku: {
		name: 'Standard_LRS'
	}
	properties: {
		supportsHttpsTrafficOnly: true
		minimumTlsVersion: 'TLS1_2'
		allowBlobPublicAccess: false
		// Azure Functions host and content storage currently use connection strings.
		allowSharedKeyAccess: true
	}
}

var storageConnectionString = 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};EndpointSuffix=${environment().suffixes.storage};AccountKey=${storageAccount.listKeys().keys[0].value}'
var contentShareName = take(toLower(replace('${functionAppName}content', '-', '')), 63)

resource hostingPlan 'Microsoft.Web/serverfarms@2024-04-01' = {
	name: hostingPlanName
	location: location
	kind: 'linux'
	sku: {
		name: 'Y1'
		tier: 'Dynamic'
	}
	properties: {
		reserved: true
	}
}

resource functionApp 'Microsoft.Web/sites@2024-04-01' = {
	name: functionAppName
	location: location
	kind: 'functionapp,linux'
	properties: {
		reserved: true
		httpsOnly: true
		serverFarmId: hostingPlan.id
		siteConfig: {
			linuxFxVersion: 'NODE|22'
			minTlsVersion: '1.2'
			scmMinTlsVersion: '1.2'
			ftpsState: 'Disabled'
			appSettings: [
				{
					name: 'FUNCTIONS_EXTENSION_VERSION'
					value: '~4'
				}
				{
					name: 'FUNCTIONS_WORKER_RUNTIME'
					value: 'node'
				}
				{
					name: 'AzureWebJobsStorage'
					value: storageConnectionString
				}
				{
					name: 'WEBSITE_CONTENTAZUREFILECONNECTIONSTRING'
					value: storageConnectionString
				}
				{
					name: 'WEBSITE_CONTENTSHARE'
					value: contentShareName
				}
				{
					name: 'COSMOS_ENDPOINT'
					value: cosmosAccount.properties.documentEndpoint
				}
				{
					name: 'COSMOS_DATABASE_ID'
					value: cosmosDatabaseId
				}
				{
					name: 'COSMOS_CONTAINER_ID'
					value: cosmosContainerId
				}
				{
					name: 'COSMOS_KEY'
					value: cosmosAccount.listKeys().primaryMasterKey
				}
				{
					name: 'AUTH0_ISSUER'
					value: auth0Issuer
				}
				{
					name: 'AUTH0_AUDIENCE'
					value: auth0Audience
				}
				{
					name: 'AUTH0_ROLES_CLAIM'
					value: auth0RolesClaim
				}
				{
					name: 'AUTH0_DEVICES_CLIENT_ID'
					value: auth0DevicesClientId
				}
				{
					name: 'AUTH0_DEVICES_CLIENT_SECRET'
					value: auth0DevicesClientSecret
				}
				{
					name: 'DEVICES_API_SCOPE'
					value: devicesApiScope
				}
				{
					name: 'DEVICES_BASE_URL'
					value: devicesBaseUrl
				}
			]
		}
	}
}

// The GitHub Actions workflow deploys with a publishing profile over HTTPS.
resource scmPublishingPolicy 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2024-04-01' = {
	parent: functionApp
	name: 'scm'
	properties: {
		allow: true
	}
}

resource ftpPublishingPolicy 'Microsoft.Web/sites/basicPublishingCredentialsPolicies@2024-04-01' = {
	parent: functionApp
	name: 'ftp'
	properties: {
		allow: false
	}
}

output deployedFunctionAppName string = functionApp.name
output functionAppUrl string = 'https://${functionApp.properties.defaultHostName}'
output hostingPlanId string = hostingPlan.id
