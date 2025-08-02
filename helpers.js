// OpenTelemetry Initialization
const { Resource } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
const { metrics } = require('@opentelemetry/api');
const { logs } = require('@opentelemetry/api-logs');
const { MeterProvider, PeriodicExportingMetricReader, ConsoleMetricExporter } = require('@opentelemetry/sdk-metrics');
const { OTLPMetricExporter } = require('@opentelemetry/exporter-metrics-otlp-http');
const { LoggerProvider, BatchLogRecordProcessor, ConsoleLogRecordExporter } = require('@opentelemetry/sdk-logs');
const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-http');
// Networking and URL handling (demo only)
const net = require('net');
const { URL } = require('url');

// Function to initialize OpenTelemetry metrics and logs
async function initializeOpenTelemetry(isCollectorAvailable, otlpEndpoint = null) {
    let metricsExporter, logsExporter;

    if (isCollectorAvailable && otlpEndpoint) {
        try {
            // Derive signal-specific URLs from base endpoint
            const baseUrl = otlpEndpoint.replace(/\/v1\/.*$/, ''); // Remove any existing /v1/* path
            const metricsUrl = `${baseUrl}/v1/metrics`;
            const logsUrl = `${baseUrl}/v1/logs`;

            console.log(`📡 Using OTLP HTTP exporters`);
            console.log(`📊 Metrics URL: ${metricsUrl}`);
            console.log(`📝 Logs URL: ${logsUrl}`);

            metricsExporter = new OTLPMetricExporter({
                url: metricsUrl,
            });

            logsExporter = new OTLPLogExporter({
                url: logsUrl,
            });
        } catch (error) {
            console.log('⚠️  Failed to create OTLP exporters, falling back to console:', error.message);
            metricsExporter = new ConsoleMetricExporter();
            logsExporter = new ConsoleLogRecordExporter();
        }
    } else {
        console.log('📟 Using console exporters (OTLP collector not available)');
        metricsExporter = new ConsoleMetricExporter();
        logsExporter = new ConsoleLogRecordExporter();
    }

    // Create resource for the application (this can be any attribute you want to add to the metrics and logs)
    const resource = new Resource({
        [ATTR_SERVICE_NAME]: 'counter-app',
        [ATTR_SERVICE_VERSION]: '1.0.0',
    });

    // Create metric reader that exports every 10 seconds
    // the MeterProvider will register every change of the counter,
    // but at export time, only the latest value is sent to the collector
    // Normally, metrics are aggregates and missing individual values is not a problem
    // If you need individual values, make exportIntervalMillis half of the interval your fastest metric changes 
    const metricReader = new PeriodicExportingMetricReader({
        exporter: metricsExporter,
        exportIntervalMillis: 10000, // 10 seconds
    });

    // Create and configure the MeterProvider
    const meterProvider = new MeterProvider({
        resource,
        readers: [metricReader],
    });

    // Set the global meter provider
    metrics.setGlobalMeterProvider(meterProvider);

    // Create log record processor for logs
    const logRecordProcessor = new BatchLogRecordProcessor(logsExporter, {
        maxExportBatchSize: 2,
        exportTimeoutMillis: 15000,
        scheduledDelayMillis: 5000,
        maxQueueSize: 100,
    });

    // Create and configure the LoggerProvider
    const loggerProvider = new LoggerProvider({
        resource,
        logRecordProcessors: [logRecordProcessor],
    });
    // ACTIVATE the logger provider
    loggerProvider.addLogRecordProcessor(logRecordProcessor);

    // Set it as global logger provider 
    logs.setGlobalLoggerProvider(loggerProvider);

    const metricsExporterType = metricsExporter instanceof ConsoleMetricExporter ? 'console' : 'OTLP';
    const logsExporterType = logsExporter instanceof ConsoleLogRecordExporter ? 'console' : 'OTLP';
    console.log(`✅ OpenTelemetry initialized with ${metricsExporterType} exporters for metrics and ${logsExporterType} exporters for logs`);

    // Get meter and logger instances
    const meter = metrics.getMeter('counter-app', '1.0.0');
    const logger = logs.getLogger('counter-app', '1.0.0');

    // Return meter and logger instances
    return { meter, logger };
}
// Function to test OTLP endpoint availability
async function testCollectorAvailability(otlpEndpoint = null) {
    if (otlpEndpoint) {
        console.log('🔍 OTLP endpoint provided in configuration');
        console.log(`📡 Testing connectivity to: ${otlpEndpoint}`);

        const result = await testEndpointConnectivity(otlpEndpoint);
        if (!result.isConnectable) {
            console.error('❌ FATAL: OTLP endpoint provided but unreachable');
            console.error(`❌ Failed to connect to: ${otlpEndpoint}`);
            console.error('❌ Please ensure the OTLP collector/endpoint is running and accessible');
            throw new Error(`OTLP endpoint unreachable: ${otlpEndpoint}`);
        }

        console.log('✅ OTLP endpoint is available and ready to receive telemetry');
        console.log('💡 Check the collector docker container logs to see the exported metrics and logs');
        return true;
    }

    // No endpoint provided - use console export
    console.log('📟 No OTLP endpoint configured, using console export');
    console.log('💡 Set OTEL_EXPORTER_OTLP_ENDPOINT to export to an OTLP collector');

    return false;
}

// Function to test endpoint connectivity
async function testEndpointConnectivity(endpoint) {
    const MAX_RETRIES = 3; // Fixed number of retries
    const RETRY_INTERVAL = 500; // 500ms between retries

    let host, port;

    try {
        const url = new URL(endpoint);
        host = url.hostname;
        port = url.port || (url.protocol === 'https:' ? 443 : 80);
    } catch (error) {
        console.error(`❌ Invalid endpoint URL: ${endpoint}`);
        return { isConnectable: false, error: 'Invalid URL' };
    }

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const isConnectable = await testConnection(host, port);

            if (isConnectable) {
                console.log(`✅ Connected to ${host}:${port}`);
                return { isConnectable: true };
            }
        } catch (error) {
            // Connection failed, continue to retry
        }

        if (attempt < MAX_RETRIES) {
            console.log(`⏳ Collector not available, retrying... (${attempt}/${MAX_RETRIES})`);
            await new Promise(resolve => setTimeout(resolve, RETRY_INTERVAL));
        }
    }

    return { isConnectable: false, error: 'Connection timeout' };
}

// Helper function to test TCP connection
function testConnection(host, port) {
    return new Promise((resolve) => {
        const socket = new net.Socket();

        const timeout = setTimeout(() => {
            socket.destroy();
            resolve(false);
        }, 1000); // 1 second timeout per attempt

        socket.connect(port, host, () => {
            clearTimeout(timeout);
            socket.destroy();
            resolve(true);
        });

        socket.on('error', () => {
            clearTimeout(timeout);
            resolve(false);
        });
    });
}

module.exports = {
    testCollectorAvailability,
    initializeOpenTelemetry
}; 