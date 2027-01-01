# Video Access Management

A Laravel and React application for managing private video access

Admins manage customers and videos and approve access requests for a limited time. Customers can request and watch videos while their access is active

## Requirements

- PHP 8.2 or later with the extensions required by Laravel and the MySQL PDO driver
- Composer
- Node.js and npm
- MySQL

## Setup

Install the project dependencies

```sh
composer install
npm install
```

Copy `.env.example` to `.env` and configure the MySQL connection. Create the database before running migrations

```sh
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
npm run build
```

Start the application

```sh
php artisan serve
```

Open the address shown in the terminal and sign in with a demo account

## Database dump

The MySQL database dump is available on [Google Drive](https://drive.google.com/drive/folders/1ygvYG8iSyaHN6VKlFUNYlfSj3bo5sGG6?usp=sharing)

You can import the dump into a MySQL database instead of running the migrations and seeder. Update the database connection in `.env` to match your MySQL configuration

The dump contains video records but not the uploaded video files. Upload a video through the admin page to test playback

## Demo accounts

These accounts are for local demos only

- Admin `admin@example.com` with password `DemoPassword123!`
- Customer `customer1@example.com` with password `DemoPassword123!`
- Customer `customer2@example.com` with password `DemoPassword123!`

The seeder leaves existing accounts with matching email addresses unchanged

## Testing

```sh
php artisan test
```

The default test configuration uses an in-memory SQLite database. For MySQL testing, use a separate disposable test database and override the test connection settings

## Video uploads

Videos can be MP4, MOV or WebM and may be up to 100 MB. Set PHP `upload_max_filesize` to at least `100M` and `post_max_size` to `110M`. Check the request size limit in your web server or reverse proxy too
