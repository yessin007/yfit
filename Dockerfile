FROM python:3.13-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN env -u RENDER_EXTERNAL_HOSTNAME YFIT_LOCAL=1 python manage.py collectstatic --noinput
USER 10001
EXPOSE 8000
CMD ["sh","-c","python manage.py migrate --noinput && python manage.py ensure_owner && exec gunicorn yfit.wsgi:application --bind 0.0.0.0:${PORT:-8000} --threads 4 --access-logfile - --no-control-socket"]
