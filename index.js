const { testCollectorAvailability, initializeOpenTelemetry } = require('./helpers');

const { metrics } = require('@opentelemetry/api');
const { logs } = require('@opentelemetry/api-logs');

// Global configuration
const COUNTER_INCREMENT_INTERVAL_MS = 2000; // 2 seconds

// Main demo application
async function startCounterDemo() {
    console.log('🚀 Starting OpenTelemetry OTLP Collector Counter Demo');

    // Read OTLP endpoint from environment variable
    // Set to null to use console export if the environment variable is not set
    const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT || null;

    // OpenTelemetry metrics and logs export is optional and the app can run without it
    // If you leave out the endpoint (or it isn't available)
    // this demo will fall back to console printing (also via otel) for both metrics and logs
    const isCollectorAvailable = await testCollectorAvailability(otlpEndpoint);

    // Initialize OpenTelemetry and get meter and logger instances
    // NOTE: in this simple demo you could use the fn return, but IRL you'd want to use the global instances
    // const { meter, logger } = await initializeOpenTelemetry(isCollectorAvailable, otlpEndpoint);
    await initializeOpenTelemetry(isCollectorAvailable, otlpEndpoint);
    const logger = logs.getLogger('counter-app', '1.0.0');
    const meter = metrics.getMeter('counter-app', '1.0.0');

    // Create counter metric (this is a persistent data buffer object)
    const counter = meter.createCounter('local_variable_counter', {
        description: 'A counter that is incremented every 2 seconds',
        unit: '1',
    });

    // Local variable for the demo
    let localVar = 0;

    console.log('🔄 Starting counter demo...');
    console.log(`📈 Counter will increment every ${COUNTER_INCREMENT_INTERVAL_MS / 1000} seconds`);
    console.log('📊 Metrics will be exported every 10 seconds');
    console.log('📝 Logs will exported in batches of 2 automatically');
    console.log('⏹️  Press Ctrl+C to stop');

    // Function to increment counter and record metric
    function incrementAndRecord() {
        localVar++;
        const timestamp = new Date().toISOString();

        // Record metric
        counter.add(1, {
            environment: 'demo',
            service: 'counter-app',
            instance: 'local'
        });

        // Send OpenTelemetry log
        logger.emit({
            severityText: 'INFO',
            body: `Demo function woke up - counter incremented to ${localVar}`,
            attributes: {
                'counter.value': localVar,
                'demo.event': 'counter_increment',
                'timestamp': timestamp,
                environment: 'demo',
                service: 'counter-app',
                instance: 'local'
            }
        });

        console.log(`📊 Counter: ${localVar} (${timestamp})`);
    }

    // Start incrementing based on global configuration
    setInterval(incrementAndRecord, COUNTER_INCREMENT_INTERVAL_MS);

    // Log initial state
    console.log(`🎯 Demo started! Initial counter value: ${localVar}`);
}

// Start the application
startCounterDemo().catch(error => {
    console.error('❌ Failed to start counter demo:', error.message);
    process.exit(1);
}); 