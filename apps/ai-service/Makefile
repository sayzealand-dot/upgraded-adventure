.PHONY: install install-dev lint format typecheck test security clean run worker

install:
	pip install -r requirements.txt

install-dev:
	pip install -r requirements-dev.txt

lint:
	ruff check . --exclude tests/

format:
	ruff format . --exclude tests/

typecheck:
	mypy --ignore-missing-imports .

test:
	pytest --cov=. --cov-report=term-missing -v --ignore=tests/test_main.py

test-all:
	pytest --cov=. --cov-report=term-missing -v

security:
	bandit -r . -c pyproject.toml
	safety check -r requirements.txt

run:
	uvicorn app:app --host 0.0.0.0 --port 8000 --reload

worker:
	celery -A workers.celery_app worker --loglevel=info

beat:
	celery -A workers.celery_app beat --loglevel=info

clean:
	rm -rf __pycache__ .pytest_cache .ruff_cache .mypy_cache *.egg-info htmlcov .coverage
	find . -name "*.pyc" -delete
	find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true

.DEFAULT_GOAL := run
