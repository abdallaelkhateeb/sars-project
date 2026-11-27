FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1



COPY requirements.txt requirements-dev.txt /app/
RUN pip install --no-cache-dir --default-timeout=100 --retries 10 -r requirements.txt
COPY . /app/

# Use daphne for ASGI/WebSocket support
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "sars_core.asgi:application"]
