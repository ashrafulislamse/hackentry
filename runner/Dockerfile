FROM mcr.microsoft.com/playwright/python:v1.49.0-noble

# The playwright base image ships Chromium + all desktop deps + a non-root user.
# We run as root inside so the /data volume and Xvfb are simple.

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py agent_prompt.py ./

ENV PYTHONUNBUFFERED=1 \
    HEADLESS=false \
    MAX_STEPS=200

EXPOSE 8787
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8787"]
