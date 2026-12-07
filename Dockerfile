FROM python:3.12-slim-bookworm

# Microsoft ODBC Driver 18, which pyodbc needs to talk to SQL Server
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl gnupg2 ca-certificates \
 && curl -sSL -O https://packages.microsoft.com/config/debian/12/packages-microsoft-prod.deb \
 && dpkg -i packages-microsoft-prod.deb \
 && rm packages-microsoft-prod.deb \
 && apt-get update \
 && ACCEPT_EULA=Y apt-get install -y --no-install-recommends msodbcsql18 unixodbc-dev \
 && apt-get purge -y --auto-remove curl gnupg2 \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /srv

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY sql ./sql

# Do not run as root inside the container
RUN useradd --create-home appuser
USER appuser

EXPOSE 5000

# 1) build/refresh the CW2 database, 2) start the API
CMD ["sh", "-c", "python -m app.init_db && gunicorn --bind 0.0.0.0:5000 --workers 2 'app:create_app()'"]
