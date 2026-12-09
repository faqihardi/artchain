<?php

use App\Http\Controllers\Api\ArtworkController;
use App\Http\Controllers\Api\AuthController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/artworks/verify', [ArtworkController::class, 'verify']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/user', fn (Request $request) => response()->json(['data' => [
        'id' => $request->user()->id,
        'name' => $request->user()->name,
        'email' => $request->user()->email,
        'blockchain_address' => $request->user()->blockchain_address,
    ]]));
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/artworks', [ArtworkController::class, 'index']);
    Route::post('/artworks', [ArtworkController::class, 'store']);
    Route::get('/artworks/{artwork}', [ArtworkController::class, 'show']);
    Route::post('/artworks/{artwork}/audit', [ArtworkController::class, 'audit']);
});
