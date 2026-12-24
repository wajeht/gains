up-d:
	docker compose --env-file ./.env down -v --rmi all
	docker compose --env-file ./.env up -d --build

build:
	docker compose --env-file ./.env down -v --rmi all
	docker compose --env-file ./.env up --build

up:
	docker compose --env-file ./.env up

down:
	docker compose --env-file ./.env down

clean:
	docker compose down --rmi all --volumes --remove-orphans

shell:
	docker compose exec gains sh

migrate:
	docker compose exec gains sh -c 'npm run migrate:latest'

seed:
	docker compose exec gains sh -c 'npm run seed:run'

fix-git:
	@git rm -r --cached . -f
	@git add .
	@git commit -m "Untrack files in .gitignore"
