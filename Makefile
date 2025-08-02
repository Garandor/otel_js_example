# OpenTelemetry OTLP Collector Demo Makefile

# Configuration
CONTAINER_NAME = otel-collector-demo
COLLECTOR_IMAGE = otel/opentelemetry-collector
CONFIG_PATH = $(PWD)/collector-config.yaml
DOCKER_PORTS = -p 4317:4317 -p 4318:4318
OTLP_ENDPOINT = http://localhost:4318

# Default target
.PHONY: start
start: docker-start app-start

# Start the complete demo (Docker + Node.js app)
.PHONY: demo
demo: 
	@echo "🔧 OpenTelemetry Demo Startup"
	@echo "==============================="
	@$(MAKE) docker-start
	@echo "🚀 Starting Node.js application..."
	@$(MAKE) app-start

# Start only the Docker OTLP Collector
.PHONY: docker-start
docker-start:
	@echo "🐳 Starting OTLP Collector..."
	@if ! command -v docker >/dev/null 2>&1; then \
		echo "🐳 Docker not available - skipping collector setup"; \
		exit 0; \
	fi
	@if docker ps --format "table {{.Names}}" | grep -q "^$(CONTAINER_NAME)$$"; then \
		echo "✅ OTLP Collector container already running"; \
	else \
		echo "🐳 Starting OTLP Collector container..."; \
		CONTAINER_ID=$$(docker run -d --name $(CONTAINER_NAME) $(DOCKER_PORTS) --rm \
			-v $(CONFIG_PATH):/etc/otelcol/config.yaml $(COLLECTOR_IMAGE) 2>/dev/null); \
		if [ $$? -eq 0 ]; then \
			echo "✅ OTLP Collector container started successfully"; \
			echo "📊 Container ID: $$CONTAINER_ID"; \
		else \
			echo "❌ Failed to start OTLP Collector container"; \
			exit 1; \
		fi; \
	fi

# Start only the Node.js application
.PHONY: app-start
app-start:
	OTEL_EXPORTER_OTLP_ENDPOINT=$(OTLP_ENDPOINT) npm start

# Stop the Docker OTLP Collector
.PHONY: docker-stop
docker-stop:
	@echo "🛑 Stopping OTLP Collector..."
	@if command -v docker >/dev/null 2>&1; then \
		if docker ps --format "table {{.Names}}" | grep -q "^$(CONTAINER_NAME)$$"; then \
			docker stop $(CONTAINER_NAME) >/dev/null 2>&1; \
			echo "✅ OTLP Collector container stopped"; \
		else \
			echo "💡 OTLP Collector container not running"; \
		fi; \
	else \
		echo "🐳 Docker not available"; \
	fi

# Check Docker and container status
.PHONY: status
status:
	@echo "📋 System Status"
	@echo "==============="
	@if command -v docker >/dev/null 2>&1; then \
		echo "🐳 Docker: Available"; \
		if docker ps --format "table {{.Names}}" | grep -q "^$(CONTAINER_NAME)$$"; then \
			echo "📊 OTLP Collector: Running"; \
			docker ps --filter "name=$(CONTAINER_NAME)" --format "table {{.ID}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"; \
		else \
			echo "📊 OTLP Collector: Not running"; \
		fi; \
	else \
		echo "🐳 Docker: Not available"; \
		echo "📊 OTLP Collector: Cannot start (Docker required)"; \
	fi
	@echo ""
	@echo "📱 Node.js app: Use 'make app-start' to start"

# Clean up everything
.PHONY: clean
clean: docker-stop
	@echo "🧹 Cleanup complete"

# Show help
.PHONY: help
help:
	@echo "OpenTelemetry OTLP Collector Demo - Make Commands"
	@echo "================================================"
	@echo ""
	@echo "Main targets:"
	@echo "  make start       - Start Docker collector then Node.js app (default)"
	@echo "  make demo        - Same as start with verbose output"
	@echo ""
	@echo "Individual components:"
	@echo "  make docker-start - Start only the OTLP Collector container"
	@echo "  make app-start    - Start only the Node.js application"
	@echo "  make docker-stop  - Stop the OTLP Collector container"
	@echo ""
	@echo "Utilities:"
	@echo "  make status      - Show Docker and container status"
	@echo "  make clean       - Stop all containers and clean up"
	@echo "  make help        - Show this help message"
	@echo ""
	@echo "Examples:"
	@echo "  make             # Start everything"
	@echo "  make docker-start && make app-start  # Start components separately"
	@echo "  make status      # Check what's running"
	@echo "  make clean       # Stop and cleanup" 