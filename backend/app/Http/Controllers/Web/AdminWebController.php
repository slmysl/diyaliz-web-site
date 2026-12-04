<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\View\View;

class AdminWebController extends Controller
{
    public function showLogin(): View|RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->route('admin.dashboard');
        }

        return view('admin.login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = mb_strtolower(trim($credentials['email']));
        $admin = AdminUser::query()->where('email', $email)->first();

        if (! $admin || ! $admin->isActive || ! Hash::check($credentials['password'], $admin->passwordHash)) {
            return back()
                ->withInput(['email' => $credentials['email']])
                ->withErrors(['email' => 'E-posta veya şifre hatalı ya da hesap pasif.']);
        }

        Auth::login($admin);
        $request->session()->regenerate();

        return redirect()->intended(route('admin.dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('admin.login');
    }

    public function dashboard(): View
    {
        return view('admin.spa', ['page' => 'dashboard']);
    }

    public function appointments(): View
    {
        return view('admin.spa', ['page' => 'appointments']);
    }

    public function doctors(): View
    {
        return view('admin.spa', ['page' => 'doctors']);
    }

    public function blog(): View
    {
        return view('admin.spa', ['page' => 'blog']);
    }

    public function gallery(): View
    {
        return view('admin.spa', ['page' => 'gallery']);
    }

    public function faq(): View
    {
        return view('admin.spa', ['page' => 'faq']);
    }

    public function diagrams(): View
    {
        return view('admin.spa', ['page' => 'diagrams']);
    }

    public function pages(): View
    {
        return view('admin.spa', ['page' => 'pages']);
    }

    public function centers(): View
    {
        return view('admin.spa', ['page' => 'centers']);
    }

    public function settings(): View
    {
        return view('admin.spa', ['page' => 'settings']);
    }

    public function users(): View
    {
        return view('admin.spa', ['page' => 'users']);
    }

    public function profile(): View
    {
        return view('admin.spa', ['page' => 'profile']);
    }
}
