import { createClient } from '@supabase/supabase-js';

const commentsSection = document.querySelector('[data-comments]');

if (commentsSection instanceof HTMLElement) {
    initializeComments(commentsSection);
}

function initializeComments(section) {
    const supabaseUrl = section.dataset.supabaseUrl?.trim();
    const supabasePublicKey = section.dataset.supabasePublicKey?.trim();
    const messageElement = section.querySelector('[data-comment-message]');
    const realtimeIndicator = section.querySelector('[data-comments-live]');
    const realtimeLabel = section.querySelector('[data-comments-live-label]');
    const authForm = section.querySelector('[data-auth-form]');
    const displayNameField = section.querySelector('[data-display-name-field]');
    const displayNameInput = section.querySelector('[name="display_name"]');
    const authSubmitButton = section.querySelector('[data-auth-submit]');
    const authToggleButton = section.querySelector('[data-auth-toggle]');
    const resendConfirmationButton = section.querySelector('[data-resend-confirmation]');
    const signedInPanel = section.querySelector('[data-signed-in-panel]');
    const currentUserElement = section.querySelector('[data-current-user]');
    const signOutButton = section.querySelector('[data-sign-out]');
    const commentForm = section.querySelector('[data-comment-form]');
    const commentsList = section.querySelector('[data-comments-list]');

    function setRealtimeStatus(label, isError = false) {
        realtimeLabel.textContent = label;
        realtimeIndicator.classList.toggle('is-error', isError);
    }

    if (!supabaseUrl || !supabasePublicKey) {
        setMessage('Komentar belum dikonfigurasi. Admin perlu mengisi SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY pada environment server.', true);
        setRealtimeStatus('BELUM DIATUR', true);
        return;
    }

    setRealtimeStatus('MENYAMBUNG');

    let supabase;

    try {
        supabase = createClient(supabaseUrl, supabasePublicKey);
    } catch (error) {
        setMessage('Konfigurasi Supabase tidak valid. Periksa URL dan public key project.', true);
        setRealtimeStatus('OFFLINE', true);
        console.error('Unable to initialize Supabase comments.', error);
        return;
    }

    let currentUser = null;
    let comments = [];
    let authenticationMode = 'sign-in';
    let editingCommentId = null;
    let isSubmitting = false;

    function setMessage(message, isError = false) {
        messageElement.textContent = message;
        messageElement.classList.toggle('is-error', isError);
    }

    function getErrorMessage(error) {
        return error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.';
    }

    function isEmailNotConfirmed(error) {
        return error?.code === 'email_not_confirmed' || /email not confirmed/i.test(error?.message ?? '');
    }

    function updateAuthenticationForm() {
        const isSigningUp = authenticationMode === 'sign-up';

        displayNameField.hidden = !isSigningUp;
        displayNameInput.disabled = !isSigningUp;
        displayNameInput.required = isSigningUp;
        displayNameInput.autocomplete = isSigningUp ? 'nickname' : 'off';
        authSubmitButton.textContent = isSigningUp ? 'Buat akun' : 'Masuk';
        authForm.querySelector('[name="password"]').autocomplete = isSigningUp ? 'new-password' : 'current-password';
        authToggleButton.textContent = isSigningUp ? 'Sudah punya akun? Masuk' : 'Buat akun';
    }

    function updateSessionUI() {
        const isSignedIn = currentUser !== null;

        authForm.hidden = isSignedIn;
        signedInPanel.hidden = !isSignedIn;
        commentForm.hidden = !isSignedIn;

        if (currentUser) {
            currentUserElement.textContent = `Masuk sebagai ${currentUser.email ?? 'pengguna'}`;
        }

        renderComments();
    }

    function formatTimestamp(timestamp) {
        const date = new Date(timestamp);

        if (Number.isNaN(date.getTime())) {
            return 'baru saja';
        }

        return new Intl.DateTimeFormat('id-ID', {
            dateStyle: 'medium',
            timeStyle: 'short',
        }).format(date);
    }

    function makeActionButton(label, action, className = 'comment-action') {
        const button = document.createElement('button');
        button.className = className;
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', action);

        return button;
    }

    function renderComment(comment) {
        const article = document.createElement('article');
        article.className = 'comment-card';

        const header = document.createElement('div');
        header.className = 'comment-card-header';

        const author = document.createElement('div');
        author.className = 'comment-card-author';

        const authorName = document.createElement('strong');
        authorName.textContent = comment.author_name;
        author.append(authorName);

        const isOwner = currentUser?.id === comment.user_id;

        if (isOwner) {
            const ownerLabel = document.createElement('span');
            ownerLabel.className = 'comment-owner-label';
            ownerLabel.textContent = 'KOMENTAR KAMU';
            author.append(ownerLabel);
        }

        const timestamp = document.createElement('time');
        timestamp.dateTime = comment.created_at;
        timestamp.textContent = formatTimestamp(comment.created_at);
        header.append(author, timestamp);
        article.append(header);

        if (editingCommentId === comment.id && isOwner) {
            const editForm = document.createElement('form');
            editForm.className = 'comment-edit-form';

            const editInput = document.createElement('textarea');
            editInput.rows = 3;
            editInput.maxLength = 2000;
            editInput.required = true;
            editInput.value = comment.body;
            editInput.setAttribute('aria-label', 'Edit komentarmu');

            const actions = document.createElement('div');
            actions.className = 'comment-card-actions';
            actions.append(
                makeActionButton('Batal', () => {
                    editingCommentId = null;
                    renderComments();
                }),
            );

            const saveButton = document.createElement('button');
            saveButton.className = 'comment-action';
            saveButton.type = 'submit';
            saveButton.textContent = 'Simpan';
            actions.append(saveButton);
            editForm.append(editInput, actions);

            editForm.addEventListener('submit', async (event) => {
                event.preventDefault();

                const body = editInput.value.trim();

                if (!body) {
                    editInput.focus();
                    return;
                }

                saveButton.disabled = true;
                try {
                    const { data, error } = await supabase
                        .from('comments')
                        .update({ body })
                        .eq('id', comment.id)
                        .select('id')
                        .maybeSingle();

                    if (error) {
                        setMessage(`Komentar gagal diperbarui: ${error.message}`, true);
                        saveButton.disabled = false;
                        return;
                    }

                    if (!data) {
                        setMessage('Komentar tidak ditemukan atau kamu tidak memiliki izin untuk mengubahnya.', true);
                        editingCommentId = null;
                        await loadComments();
                        return;
                    }

                    editingCommentId = null;
                    setMessage('Komentar berhasil diperbarui.');
                    await loadComments();
                } catch (requestError) {
                    setMessage(`Komentar gagal diperbarui: ${getErrorMessage(requestError)}`, true);
                    saveButton.disabled = false;
                }
            });

            article.append(editForm);
            window.requestAnimationFrame(() => editInput.focus());

            return article;
        }

        const body = document.createElement('p');
        body.className = 'comment-card-body';
        body.textContent = comment.body;
        article.append(body);

        if (isOwner) {
            const actions = document.createElement('div');
            actions.className = 'comment-card-actions';
            actions.append(
                makeActionButton('Edit', () => {
                    editingCommentId = comment.id;
                    renderComments();
                }),
                makeActionButton('Hapus', async () => {
                    if (!window.confirm('Hapus komentar ini?')) {
                        return;
                    }

                    try {
                        const { data, error } = await supabase
                            .from('comments')
                            .delete()
                            .eq('id', comment.id)
                            .select('id')
                            .maybeSingle();

                        if (error) {
                            setMessage(`Komentar gagal dihapus: ${error.message}`, true);
                            return;
                        }

                        if (!data) {
                            setMessage('Komentar tidak ditemukan atau kamu tidak memiliki izin untuk menghapusnya.', true);
                            await loadComments();
                            return;
                        }

                        setMessage('Komentar berhasil dihapus.');
                        await loadComments();
                    } catch (requestError) {
                        setMessage(`Komentar gagal dihapus: ${getErrorMessage(requestError)}`, true);
                    }
                }),
            );
            article.append(actions);
        }

        return article;
    }

    function renderComments() {
        commentsList.replaceChildren();

        if (comments.length === 0) {
            const emptyMessage = document.createElement('p');
            emptyMessage.className = 'comment-empty';
            emptyMessage.textContent = 'Belum ada komentar. Jadilah yang pertama berbagi cerita.';
            commentsList.append(emptyMessage);

            return;
        }

        comments.forEach((comment) => {
            commentsList.append(renderComment(comment));
        });
    }

    async function loadComments() {
        try {
            const { data, error } = await supabase
                .from('comments')
                .select('id, user_id, author_name, body, created_at')
                .order('created_at', { ascending: false })
                .limit(100);

            if (error) {
                setMessage(`Komentar gagal dimuat: ${error.message}`, true);
                return;
            }

            comments = data ?? [];
            renderComments();
        } catch (requestError) {
            setMessage(`Komentar gagal dimuat: ${getErrorMessage(requestError)}`, true);
        }
    }

    authForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (isSubmitting) {
            return;
        }

        isSubmitting = true;
        authSubmitButton.disabled = true;
        setMessage('');

        const formData = new FormData(authForm);
        const email = String(formData.get('email')).trim();
        const password = String(formData.get('password'));
        let error;

        try {
            if (authenticationMode === 'sign-up') {
                const displayName = String(formData.get('display_name')).trim();
                const result = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { display_name: displayName },
                        emailRedirectTo: window.location.origin,
                    },
                });

                error = result.error;

                if (!error && !result.data.session) {
                    setMessage('Akun dibuat. Periksa email untuk konfirmasi, lalu masuk.');
                    resendConfirmationButton.hidden = false;
                    authForm.reset();
                } else if (!error) {
                    setMessage('Akun berhasil dibuat dan kamu sudah masuk.');
                }
            } else {
                const result = await supabase.auth.signInWithPassword({ email, password });
                error = result.error;

                if (!error) {
                    setMessage('Berhasil masuk.');
                    authForm.reset();
                }
            }
        } catch (requestError) {
            if (isEmailNotConfirmed(requestError)) {
                setMessage('Email belum dikonfirmasi. Buka email konfirmasi dan klik tautannya sebelum masuk. Jika belum menerima email, kirim ulang konfirmasi di sini.', true);
                resendConfirmationButton.hidden = false;
            } else {
                setMessage(`Autentikasi gagal: ${getErrorMessage(requestError)}`, true);
            }
        }

        if (error && isEmailNotConfirmed(error)) {
            setMessage('Email belum dikonfirmasi. Buka email konfirmasi dan klik tautannya sebelum masuk. Jika belum menerima email, kirim ulang konfirmasi di sini.', true);
            resendConfirmationButton.hidden = false;
        } else if (error) {
            setMessage(`Autentikasi gagal: ${error.message}`, true);
        }

        isSubmitting = false;
        authSubmitButton.disabled = false;
    });

    authToggleButton.addEventListener('click', () => {
        authenticationMode = authenticationMode === 'sign-in' ? 'sign-up' : 'sign-in';
        updateAuthenticationForm();
        resendConfirmationButton.hidden = true;
        setMessage('');
    });

    resendConfirmationButton.addEventListener('click', async () => {
        const emailInput = authForm.querySelector('[name="email"]');
        const email = emailInput.value.trim();

        if (!emailInput.checkValidity()) {
            emailInput.reportValidity();
            return;
        }

        resendConfirmationButton.disabled = true;
        setMessage('Mengirim ulang email konfirmasi...');

        try {
            const { error } = await supabase.auth.resend({
                type: 'signup',
                email,
                options: { emailRedirectTo: window.location.origin },
            });

            if (error) {
                setMessage(`Email konfirmasi gagal dikirim: ${error.message}`, true);
                return;
            }

            setMessage('Email konfirmasi terkirim. Periksa kotak masuk dan folder spam.');
        } catch (requestError) {
            setMessage(`Email konfirmasi gagal dikirim: ${getErrorMessage(requestError)}`, true);
        } finally {
            resendConfirmationButton.disabled = false;
        }
    });

    signOutButton.addEventListener('click', async () => {
        signOutButton.disabled = true;

        try {
            const { error } = await supabase.auth.signOut();

            if (error) {
                setMessage(`Gagal keluar: ${error.message}`, true);
                return;
            }

            setMessage('Kamu sudah keluar.');
        } catch (requestError) {
            setMessage(`Gagal keluar: ${getErrorMessage(requestError)}`, true);
        } finally {
            signOutButton.disabled = false;
        }
    });

    commentForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!currentUser || isSubmitting) {
            return;
        }

        const bodyInput = commentForm.querySelector('[name="body"]');
        const body = bodyInput.value.trim();

        if (!body) {
            bodyInput.focus();
            return;
        }

        isSubmitting = true;
        const submitButton = commentForm.querySelector('[type="submit"]');
        submitButton.disabled = true;

        try {
            const { error } = await supabase.from('comments').insert({ body });

            if (error) {
                setMessage(`Komentar gagal dikirim: ${error.message}`, true);
                return;
            }

            commentForm.reset();
            setMessage('Komentar berhasil dikirim.');
            await loadComments();
        } catch (requestError) {
            setMessage(`Komentar gagal dikirim: ${getErrorMessage(requestError)}`, true);
        } finally {
            isSubmitting = false;
            submitButton.disabled = false;
        }
    });

    updateAuthenticationForm();
    updateSessionUI();

    supabase.auth.onAuthStateChange((_event, session) => {
        currentUser = session?.user ?? null;
        updateSessionUI();
    });

    supabase
        .channel('public-comments')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'comments',
        }, () => {
            loadComments();
        })
        .subscribe((status, error) => {
            if (status === 'SUBSCRIBED') {
                setRealtimeStatus('TERHUBUNG');
                setMessage('Terhubung. Komentar akan diperbarui secara langsung.');
                loadComments();
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                setRealtimeStatus('OFFLINE', true);
                setMessage(`Koneksi komentar realtime gagal${error ? `: ${error.message}` : '.'}`, true);
            }
        });
}
