<?php

namespace App\Providers;

use App\Services\Blockchain\ArtworkBlockchain;
use App\Services\Blockchain\HttpArtworkBlockchain;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(ArtworkBlockchain::class, HttpArtworkBlockchain::class);
    }

    public function boot(): void
    {
        //
    }
}
