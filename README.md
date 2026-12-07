# ProfileService (MAL2018 / COMP2001 Assessment 2)

Profile microservice for the Trail App. It stores member profiles, favourite activities
and saved trails. Members manage their own profile and admins can manage any profile.

- **API:** Python, Flask, flasgger (Swagger), JSON, RESTful
- **Database:** SQL Server 2022 in Docker, schema CW2 (tables, view, stored procedures and trigger in `sql/`)
- **Login:** the existing Authenticator API (no passwords are stored), then a short-lived signed token
- **Frontend:** plain HTML, CSS and JavaScript in `app/static/`, served by Flask
- **Docker Hub image:** `fwoei/profileservice-api:1.0`

## Run it

Requires Docker Desktop.

    git clone https://github.com/FangWoei/MAL2018-Ass-2.git
    cd MAL2018-Ass-2
    copy .env.example .env
    docker compose up -d

On macOS or Linux use `cp` instead of `copy`. The first start downloads the images and builds
the database from the scripts in `sql/`, so allow a minute or two.

| What                            | URL                                                     |
| ------------------------------- | ------------------------------------------------------- |
| Swagger documentation           | http://localhost:5000/apidocs/                          |
| Web page                        | http://localhost:5000/                                  |
| SQL Server (optional, for SSMS) | localhost,1434 with login sa and the password from .env |

Stop with `docker compose down` (add `-v` to also delete the database).

## Demo accounts

Log in with the three accounts from Table 2 of the assessment brief (the passwords are in the brief):
grace@plymouth.ac.uk (Admin), tim@plymouth.ac.uk (User), ada@plymouth.ac.uk (User).

## Endpoints

| Method and path    | Who              | Purpose                                                                 |
| ------------------ | ---------------- | ----------------------------------------------------------------------- |
| POST /login        | anyone           | Check the email and password with the Authenticator API, return a token |
| POST /profile      | signed-in member | Create my profile with only a username                                  |
| GET /profile       | signed-in member | View my profile                                                         |
| PUT /profile       | signed-in member | Update my profile                                                       |
| DELETE /profile    | signed-in member | Delete my profile and associated data                                   |
| GET /users         | admin            | List and search profiles                                                |
| GET /users/{id}    | admin            | View any profile                                                        |
| PUT /users/{id}    | admin            | Edit any profile                                                        |
| DELETE /users/{id} | admin            | Delete any profile                                                      |

## Project layout

    app/                  Flask application: routes, validation, security, database access, static frontend
    sql/                  CW2 database scripts, run in order on start-up by app/init_db.py
    Dockerfile            builds the API image
    docker-compose.yml    runs the database and the API together

## Configuration

Copy `.env.example` to `.env`. The values in it are demo values for local use only.
`.env` is ignored by Git and must never be committed.
