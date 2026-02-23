FROM node:18-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim
WORKDIR /app/backend

# Install Python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY backend/ .

# Copy frontend build to /app/frontend/dist (main.py looks at parent.parent / "frontend" / "dist")
COPY --from=frontend-build /app/frontend/dist /app/frontend/dist

EXPOSE ${PORT:-8000}

CMD ["python", "main.py"]
