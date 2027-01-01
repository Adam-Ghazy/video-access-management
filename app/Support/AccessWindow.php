<?php

namespace App\Support;

use Carbon\Carbon;

class AccessWindow
{
    public static function rules(): array
    {
        return [
            'starts_at' => ['required', 'date_format:Y-m-d\TH:i'],
            'expires_at' => ['required', 'date_format:Y-m-d\TH:i', 'after:starts_at'],
        ];
    }

    public static function messages(): array
    {
        return ['expires_at.after' => 'End must be later than start. Check the date and time, including AM or PM.'];
    }

    public static function toUtc(array $data): array
    {
        return [
            Carbon::createFromFormat('!Y-m-d\TH:i', $data['starts_at'], 'Asia/Jakarta')->utc(),
            Carbon::createFromFormat('!Y-m-d\TH:i', $data['expires_at'], 'Asia/Jakarta')->utc(),
        ];
    }
}
