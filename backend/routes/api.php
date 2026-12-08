<?php

use App\Http\Controllers\Api\V1\{AdminController,AdvisorController,AuthController,ChatController,MediaController,PublicController};
use App\Http\Middleware\EnsureStaff;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });
    });
    Route::get('/site', [PublicController::class, 'site']);
    Route::get('/pages/{kind}/{slug}', [PublicController::class, 'page']);
    Route::get('/posts', [PublicController::class, 'posts']);
    Route::get('/published-slugs', [PublicController::class, 'slugs']);
    Route::get('/lenders', [PublicController::class, 'lenders']);
    Route::post('/advisor', AdvisorController::class)->middleware('throttle:10,1');
    Route::post('/enquiries', [PublicController::class, 'enquiry'])->middleware('throttle:10,1');
    Route::post('/partner-applications', [PublicController::class, 'partner'])->middleware('throttle:10,1');
    Route::get('/media/{name}', [MediaController::class, 'show'])->where('name', '[^/]+');
    Route::post('/chat', [ChatController::class, 'visitorSend'])->middleware('throttle:30,1');
    Route::get('/chat', [ChatController::class, 'visitorRead'])->middleware('throttle:60,1');
    Route::post('/chat/handover', [ChatController::class, 'handover'])->middleware('throttle:10,1');

    Route::middleware(['auth:sanctum', EnsureStaff::class])->prefix('admin')->group(function () {
        // Register fixed endpoints before the catch-all resource routes below.
        Route::post('/media', [MediaController::class, 'upload']);
        Route::get('/media', [MediaController::class, 'index']);
        Route::delete('/media/{name}', [MediaController::class, 'destroy'])->where('name', '[^/]+');
        Route::get('/chat/conversations', [ChatController::class, 'staffIndex']);
        Route::get('/chat/conversations/{id}/messages', [ChatController::class, 'staffMessages']);
        Route::patch('/chat/conversations/{id}', [ChatController::class, 'staffStatus']);
        Route::post('/chat/conversations/{id}/messages', [ChatController::class, 'staffReply']);
        Route::put('/seo', [AdminController::class, 'upsertSeo']);
        Route::delete('/seo', [AdminController::class, 'deleteSeo']);
        Route::get('/{resource}', [AdminController::class, 'index']);
        Route::post('/{resource}', [AdminController::class, 'store']);
        Route::put('/{resource}/{id}', [AdminController::class, 'update']);
        Route::delete('/{resource}/{id}', [AdminController::class, 'destroy']);
    });
});
