<?php

namespace Tests\Unit;

use App\Support\AccessWindow;
use Illuminate\Translation\ArrayLoader;
use Illuminate\Translation\Translator;
use Illuminate\Validation\Factory;
use PHPUnit\Framework\TestCase;

class AccessWindowValidationTest extends TestCase
{
    private function validateWindow(string $start, string $end): \Illuminate\Validation\Validator
    {
        $factory = new Factory(new Translator(new ArrayLoader(), 'en'));
        return $factory->make(['starts_at' => $start, 'expires_at' => $end], AccessWindow::rules(), AccessWindow::messages());
    }

    public function test_same_day_later_time_is_valid(): void
    {
        $this->assertTrue($this->validateWindow('2027-01-01T09:00', '2027-01-01T15:00')->passes());
    }

    public function test_equal_and_earlier_times_show_clear_error(): void
    {
        foreach (['2027-01-01T15:00', '2027-01-01T09:00'] as $end) {
            $validator = $this->validateWindow('2027-01-01T15:00', $end);
            $this->assertFalse($validator->passes());
            $this->assertSame('End must be later than start. Check the date and time, including AM or PM.', $validator->errors()->first('expires_at'));
        }
    }

    public function test_jakarta_times_convert_to_utc_across_date_boundary(): void
    {
        [$start, $end] = AccessWindow::toUtc(['starts_at' => '2027-01-01T00:15', 'expires_at' => '2027-01-01T01:15']);
        $this->assertSame('2026-12-31 17:15:00', $start->format('Y-m-d H:i:s'));
        $this->assertSame('2026-12-31 18:15:00', $end->format('Y-m-d H:i:s'));
        $this->assertTrue($end->greaterThan($start));
    }
}
