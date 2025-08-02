# OpenTelemetry OTLP Collector Counter Demo

A focused Node.js demo that shows how to count up a local variable every 5 seconds and publish OpenTelemetry metrics and logs to an OTLP Collector. The application automatically manages Docker containers and gracefully falls back to console export when the collector is unavailable.

## How to run
- `npm start` will run the app in console log mode only
- `make` will run a docker container to receive metrics/logs and then run the js app with env var added to use it OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317 (defined in makefile)

## Features

- Increments a local counter variable every 5 seconds
- Runs indefinitely until killed
- Uses OpenTelemetry to create and track counter metrics
- **Structured Logging** - emits OpenTelemetry logs on every counter increment with rich metadata
- **Dual Export** - exports both metrics and logs to the same OTLP endpoint
- **Automatic Docker container management** - starts OTLP Collector if Docker is available
- **Automatic collector availability testing** - retries for 5 seconds before fallback
- **Graceful degradation** - falls back to console export when collector unavailable

## Prerequisites

1. **Node.js** (version 14 or higher)
2. **Make** (for running Makefile commands)
3. **Docker** (optional - for OTLP Collector, will fall back to console export if not available)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Optional)

The application automatically loads environment variables from a `.env` file. Key configuration options:

```bash
# OTLP Endpoint Configuration (optional)
# ⚠️  IMPORTANT: If provided, this endpoint is MANDATORY and must be reachable
# ⚠️  Application will EXIT WITH ERROR if endpoint is provided but unreachable
# If not provided, app will use console export (displays metrics and logs in terminal)

# OTLP endpoint (supports all signal types: metrics, logs, traces)
# OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318

# For remote/production OTLP collectors:
# OTEL_EXPORTER_OTLP_ENDPOINT=https://your-otlp-collector.example.com:4318

# Optional: OpenTelemetry log level for debugging
# OTEL_LOG_LEVEL=debug
```

**Endpoint Behavior:**

| Configuration | Behavior |
|--------------|----------|
| **`otlpEndpoint = null`** | 📟 **Console export** - displays metrics and logs in terminal |
| **`otlpEndpoint = 'http://...'`** | ❌ **MANDATORY** - exits with error if unreachable, used for both metrics and logs |

**Export Behavior:**
- 🐳 **OTLP collector available** → Exports metrics to OTLP collector
- 📟 **OTLP collector unavailable** → Always exports metrics to console (demo fallback)



## Usage

### Start the Complete Demo

```bash
make start
```
or simply:
```bash
make
```

This will **automatically**:
- Check if Docker is available and start the OTLP Collector container
- Start the Node.js application
- Initialize OpenTelemetry with the appropriate exporter:
  - **OTLP exporter** when collector is available
  - **Console exporter** when collector is unavailable (automatic fallback)
- Create a counter metric that increments every 5 seconds
- Export metrics every 10 seconds

### Individual Component Management

```bash
# Start only the Docker OTLP Collector
make docker-start

# Start only the Node.js application
make app-start

# Stop the Docker collector
make docker-stop

# Check status of Docker and collector
make status

# Clean up everything
make clean

# Show all available commands
make help
```

### Alternative Start Options

```bash
# Start with verbose output
make demo

# Manual sequence
make docker-start && make app-start

# Start only the Node.js app (no Docker management)
npm start
```

### Sample Output

**With Docker Available (`make start`):**
```
🐳 Starting OTLP Collector...
🐳 Starting OTLP Collector container...
✅ OTLP Collector container started successfully
📊 Container ID: abc123...
npm start
🚀 Starting OpenTelemetry OTLP Collector Counter Demo
🔍 Testing OTLP Collector availability...
✅ OTLP Collector is available and ready to receive metrics
📡 Collector available, using OTLP HTTP exporter
✅ OpenTelemetry initialized with OTLP exporter
🔄 Starting counter demo...
📈 Counter will increment every 5 seconds and export metrics to OTLP collector
📊 Counter: 1 (2025-01-01T12:00:05.123Z)
```

**Checking Status (`make status`):**
```
📋 System Status
===============
🐳 Docker: Available
📊 OTLP Collector: Running
CONTAINER ID   IMAGE                          STATUS         PORTS
abc123def456   otel/opentelemetry-collector   Up 2 minutes   0.0.0.0:4317-4318->4317-4318/tcp

📱 Node.js app: Use 'make app-start' to start
```

**With Explicit Endpoint (Production):**
```bash
# Set endpoint and run
OTEL_EXPORTER_OTLP_ENDPOINT=https://my-collector.example.com:4318 npm start

# Output:
🔍 OTLP endpoint provided via environment variable
📡 Testing connectivity to: https://my-collector.example.com:4318
✅ Connected to my-collector.example.com:4318
📡 Using OTLP HTTP exporter (explicit endpoint)
📡 Export URL: https://my-collector.example.com:4318/v1/metrics
```

**Endpoint Failure (Exits with Error):**
```bash
# Unreachable endpoint - app exits
OTEL_EXPORTER_OTLP_ENDPOINT=http://unreachable:4318 npm start

# Output:
🔍 OTLP endpoint provided via environment variable
📡 Testing connectivity to: http://unreachable:4318
⏳ Mandatory endpoint not reachable, retrying... (1/3)
⏳ Mandatory endpoint not reachable, retrying... (2/3)
❌ FATAL: OTLP endpoint provided but unreachable
❌ Failed to connect to: http://unreachable:4318
❌ Please ensure the OTLP collector/endpoint is running and accessible
❌ Or remove the OTEL_EXPORTER_OTLP_*_ENDPOINT environment variables
❌ Failed to start counter demo: OTLP endpoint unreachable: http://unreachable:4318
```

**Without Docker (Console Export Enabled):**
```
🔧 OpenTelemetry Demo Startup
===============================
🐳 Docker not available - skipping collector setup
🚀 Starting Node.js application...
🚀 Starting OpenTelemetry OTLP Collector Counter Demo
📟 Using console exporter (OTLP collector not available, console export enabled)
✅ OpenTelemetry initialized with console exporter
📊 Counter: 1 (2025-01-01T12:00:05.123Z)
{
  descriptor: { name: 'local_variable_counter', ... },
  dataPoints: [{ value: 1, attributes: {...} }]
}
```

**Without Docker (Demo Console Fallback):**
```
🐳 Starting OTLP Collector...
🐳 Docker not available - skipping collector setup
🚀 Starting OpenTelemetry OTLP Collector Counter Demo
🧪 DEMO: No OTLP endpoint configured, checking localhost fallback
⚠️  WARNING: This is a demo - production should set OTEL_EXPORTER_OTLP_ENDPOINT
🔍 Testing default OTLP Collector availability (localhost:4318)...
⚠️  WARNING: Default OTLP Collector not available
⚠️  Demo: falling back to console export
📟 Using console exporter (OTLP collector not available)
✅ OpenTelemetry initialized with console exporter
📈 Counter will increment every 5 seconds and export metrics to console
📊 Metrics will be exported every 10 seconds
📊 Counter: 1 (2025-01-01T12:00:05.123Z)
💡 Note: Using console exporter - metrics will be displayed in this terminal
```

### Stop the Application

**Stop the Node.js app:**
- Press `Ctrl+C` in the terminal running the app

**Stop the Docker collector:**
```bash
make docker-stop
```

**Stop everything and clean up:**
```bash
make clean
```

**Note:** When using `make start`, you'll need to manually stop the Docker container with `make docker-stop` or `make clean` after stopping the Node.js app, as the Makefile approach separates container lifecycle management.

## Viewing Metrics

### OTLP Collector Logs
When the collector is running, you can view exported metrics in the Docker container logs:

```bash
# View collector logs
docker logs otel-collector-demo

# Follow collector logs in real-time
docker logs -f otel-collector-demo
```

### Console Export (automatic fallback)
When no OTLP collector is available, metrics are automatically displayed in the terminal output.

## Metric Details

- **Metric Name**: `local_variable_counter`
- **Type**: Counter
- **Description**: A counter that increments every 5 seconds
- **Labels**:
  - `counter.name`: "local_variable"
  - `app.version`: "1.0.0"
- **Export Interval**: Every 10 seconds

## Project Structure

```
opentelemetry-gcp-metrics/
├── .env                   # Environment variables (edit with your values)
├── index.js              # Main demo application (counter, metrics, GCP integration)
├── helpers.js            # Helper functions (validation, permissions, shutdown)
├── package.json           # Dependencies and scripts
├── package-lock.json      # Lock file
└── README.md             # This file
```

## Troubleshooting

### Common Issues

1. **Authentication Error**: Ensure `GOOGLE_APPLICATION_CREDENTIALS` points to a valid service account key file
2. **Permission Denied**: Verify the service account has `Monitoring Metric Writer` role
3. **Project Not Found**: Check that `GOOGLE_CLOUD_PROJECT` is set to the correct project ID
4. **Metrics Not Appearing**: It may take a few minutes for metrics to appear in Google Cloud Monitoring

### Permission Validation

The application automatically tests GCP permissions during startup:

- **✅ Success**: Shows "GCP permissions test completed - service account appears to have write access"
- **⚠️ Warning**: If permission issues are detected, you'll see detailed warnings like:
  ```
  ⚠️  WARNING: GCP Service Account Permission Issue Detected!
  ⚠️  The provided service account may not have write permissions to Google Cloud Monitoring.
  ⚠️  Please ensure your service account has the following roles:
  ⚠️    - Monitoring Metric Writer
  ⚠️    - Monitoring Editor (optional)
  ```

The application will continue running even with permission issues, but metrics won't be exported to GCP.

### Debug Mode

To enable debug logging, set the environment variable:

```bash
export OTEL_LOG_LEVEL=debug
``` 