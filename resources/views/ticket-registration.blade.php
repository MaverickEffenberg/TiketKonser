<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f4f5ef">
    <title>Formulir Pendaftaran Tiket | Suara Kota</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body>
    <header class="site-header">
        <a class="wordmark" href="/" aria-label="Suara Kota, beranda">
            <span class="wordmark-icon" aria-hidden="true">SK</span>
            <span>suara<span class="wordmark-light">kota</span></span>
        </a>
        <span class="header-edition"><span class="live-dot"></span> EDISI 2026</span>
    </header>

    <main class="registration-shell">
        <section class="registration-form-panel" aria-labelledby="form-title">
            <div class="form-heading">
                <p class="eyebrow"><span class="eyebrow-line"></span> PENDAFTARAN TIKET</p>
                <h1 id="form-title">Formulir pendaftaran <span>tiket.</span></h1>
                <p class="form-intro">Isi detail di bawah untuk memilih tiketmu ke Suara Kota Festival.</p>
            </div>

            <form class="ticket-form" method="POST" action="{{ route('ticket-registrations.store') }}">
                @csrf

                @if (session('status'))
                    <p class="form-feedback form-feedback-success" role="status">{{ session('status') }}</p>
                @endif

                @if ($errors->any())
                    <div class="form-feedback form-feedback-error" role="alert">
                        <p>Periksa kembali data yang kamu masukkan:</p>
                        <ul>
                            @foreach ($errors->all() as $error)
                                <li>{{ $error }}</li>
                            @endforeach
                        </ul>
                    </div>
                @endif

                <fieldset class="form-section">
                    <legend><span class="section-number">01</span> Data mahasiswa</legend>
                    <div class="field-grid">
                        <label class="form-field" for="full-name">
                            <span>Nama mahasiswa</span>
                            <input id="full-name" name="full_name" type="text" placeholder="Nama sesuai identitas" autocomplete="name" value="{{ old('full_name') }}" required>
                        </label>
                        <label class="form-field" for="student-email">
                            <span>Student Email</span>
                            <input id="student-email" name="student_email" type="email" placeholder="nama@email.com" autocomplete="email" value="{{ old('student_email') }}" required>
                        </label>
                        <label class="form-field" for="phone">
                            <span>Nomor WhatsApp</span>
                            <input id="phone" name="phone" type="tel" placeholder="08xx xxxx xxxx" autocomplete="tel" value="{{ old('phone') }}" required>
                        </label>
                        <label class="form-field" for="ticket-quantity">
                            <span>Jumlah tiket</span>
                            <select id="ticket-quantity" name="ticket_quantity">
                                <option value="1" @selected(old('ticket_quantity', '1') == '1')>1 tiket</option>
                                <option value="2" @selected(old('ticket_quantity') == '2')>2 tiket</option>
                                <option value="3" @selected(old('ticket_quantity') == '3')>3 tiket</option>
                                <option value="4" @selected(old('ticket_quantity') == '4')>4 tiket</option>
                            </select>
                        </label>
                    </div>
                </fieldset>

                <fieldset class="form-section ticket-section">
                    <legend><span class="section-number">02</span> Pilih kategori tiket</legend>
                    <div class="ticket-options">
                        <label class="ticket-option">
                            <input type="radio" name="ticket_category" value="festival" @checked(old('ticket_category', 'festival') === 'festival') required>
                            <span class="ticket-option-content">
                                <span class="ticket-option-top"><span class="ticket-name">Festival</span><span class="ticket-radio" aria-hidden="true"></span></span>
                                <span class="ticket-description">Akses area festival</span>
                                <span class="ticket-price">Rp 275.000 <small>/ orang</small></span>
                            </span>
                        </label>
                        <label class="ticket-option">
                            <input type="radio" name="ticket_category" value="plus" @checked(old('ticket_category') === 'plus')>
                            <span class="ticket-option-content">
                                <span class="ticket-option-top"><span class="ticket-name">Festival Plus</span><span class="ticket-radio" aria-hidden="true"></span></span>
                                <span class="ticket-description">Akses prioritas + lounge</span>
                                <span class="ticket-price">Rp 490.000 <small>/ orang</small></span>
                            </span>
                        </label>
                    </div>
                </fieldset>

                <div class="form-footer">
                    <p class="secure-note"><span class="secure-mark" aria-hidden="true">✓</span> Data pemesan tetap aman</p>
                    <button class="continue-button" type="submit">Kirim pendaftaran <span aria-hidden="true">→</span></button>
                </div>
            </form>
        </section>

        <aside class="event-panel" aria-label="Informasi Suara Kota Festival">
            <div class="event-photo" role="img" aria-label="Penonton menikmati konser musik bersama-sama"></div>
            <div class="event-shade"></div>
            <div class="event-topline"><span class="event-tag">LIVE MUSIC · JAKARTA</span><span class="event-year">2026</span></div>
            <div class="event-copy">
                <p class="event-kicker">SATU PANGGUNG, BANYAK CERITA</p>
                <h2>Suara<br> Kota<span>.</span></h2>
                <div class="event-rule"></div>
                <div class="event-details">
                    <div><span>TANGGAL</span><strong>Sabtu, 24 Oktober 2026</strong></div>
                    <div><span>LOKASI</span><strong>Eco Park Ancol, Jakarta</strong></div>
                </div>
            </div>
            <div class="event-stamp" aria-hidden="true"><span>SUARA<br>KOTA</span><b>26</b></div>
            <p class="image-credit">MALAM YANG PANTAS DIKENANG</p>
        </aside>
    </main>

    <section
        class="comments-section"
        aria-labelledby="comments-title"
        data-comments
        data-supabase-url="{{ config('services.supabase.url') }}"
        data-supabase-public-key="{{ config('services.supabase.public_key') }}"
    >
        <div class="comments-heading">
            <div>
                <p class="eyebrow"><span class="eyebrow-line"></span> CERITA KOMUNITAS</p>
                <h2 id="comments-title">Suara dari <span>kota.</span></h2>
                <p class="comments-intro">Masuk untuk berbagi cerita. Komentar baru akan muncul langsung.</p>
            </div>
            <span class="comments-live" data-comments-live>
                <span class="live-dot"></span>
                <span data-comments-live-label>BELUM DIATUR</span>
            </span>
        </div>

        <div class="comments-panel">
            <p class="comment-message" data-comment-message role="status" aria-live="polite">
                Menghubungkan ke komunitas...
            </p>

            <div class="comment-auth" data-comment-auth>
                <form class="comment-form" data-auth-form>
                    <label class="form-field" for="comment-display-name" data-display-name-field hidden>
                        <span>Nama tampilan</span>
                        <input id="comment-display-name" type="text" name="display_name" maxlength="80" autocomplete="nickname" disabled>
                    </label>
                    <label class="form-field" for="comment-email">
                        <span>Email</span>
                        <input id="comment-email" type="email" name="email" maxlength="254" autocomplete="email" required>
                    </label>
                    <label class="form-field" for="comment-password">
                        <span>Kata sandi</span>
                        <input id="comment-password" type="password" name="password" minlength="8" autocomplete="current-password" required>
                    </label>
                    <div class="comment-auth-actions">
                        <button class="continue-button" type="submit" data-auth-submit>Masuk</button>
                        <button class="comment-text-button" type="button" data-auth-toggle>Buat akun</button>
                        <button class="comment-text-button" type="button" data-resend-confirmation hidden>Kirim ulang email konfirmasi</button>
                    </div>
                </form>

                <div class="comment-signed-in" data-signed-in-panel hidden>
                    <p data-current-user></p>
                    <button class="comment-text-button" type="button" data-sign-out>Keluar</button>
                </div>
            </div>

            <form class="comment-form comment-compose" data-comment-form hidden>
                <label class="form-field" for="new-comment">
                    <span>Tulis komentarmu</span>
                    <textarea id="new-comment" name="body" rows="3" maxlength="2000" placeholder="Apa cerita yang ingin kamu bagikan?" required></textarea>
                </label>
                <button class="continue-button" type="submit">Kirim komentar <span aria-hidden="true">→</span></button>
            </form>

            <div class="comments-list" data-comments-list aria-live="polite"></div>
        </div>
    </section>

    <footer class="site-footer"><span>© 2026 SUARA KOTA FESTIVAL</span><span>JAKARTA, INDONESIA</span></footer>
</body>
</html>
