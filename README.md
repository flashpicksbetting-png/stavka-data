# Ставка дня — серверная часть

GitHub Actions по расписанию запускает scripts/scan.mjs, который считает ставки по данным PropLine и сохраняет data.json (для приложения) и state.json (служебное).
Ключ PropLine хранится в секрете репозитория PROPLINE_KEY. Ручной запуск: вкладка Actions → scan → Run workflow.
