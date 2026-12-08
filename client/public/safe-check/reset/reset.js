"use strict";
/* Scan This Item — password reset landing page (Marcus Pass 1
   spec item 8, Dec 7, 2026). This page is deliberately BARE:
   no external scripts, images, fonts, beacons or analytics —
   the file list for /safe-check/reset/ is exactly index.html
   + reset.js, and the strict CSP in vercel.json enforces it.
   The reset token arrives in the URL FRAGMENT (#token=...),
   which browsers never send to a server: it is read into this
   closure exactly once, the address bar and history entry are
   scrubbed IMMEDIATELY (before any network call), and the
   token is only ever sent in the JSON POST body. It is never
   written to localStorage, sessionStorage or a cookie. */
(function () {
  var STR = {
 "ar": {
  "backToSignin": "العودة إلى تسجيل الدخول",
  "confirmPwLbl": "تأكيد كلمة المرور الجديدة",
  "errInvalidEmail": "يبدو أن عنوان البريد الإلكتروني هذا غير صحيح.",
  "errOrigin": "تم حظر هذا الطلب. افتح scanthisitem.com مباشرة وحاول مرة أخرى.",
  "errRateLimited": "محاولات كثيرة جدًا — انتظر بضع دقائق وحاول مرة أخرى.",
  "errServer": "حدث خطأ من جانبنا — يرجى المحاولة مرة أخرى بعد قليل.",
  "forgotPw": "هل نسيت كلمة المرور؟",
  "newPwLbl": "كلمة المرور الجديدة",
  "pwHint": "يجب أن تتكون كلمات المرور من 8 أحرف على الأقل.",
  "resetGo": "حفظ كلمة المرور الجديدة",
  "resetInvalid": "رابط إعادة التعيين هذا غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا من صفحة تسجيل الدخول.",
  "resetManual": "لم يتم إعداد إرسال البريد بعد، لذا لم يتم إرسال أي رابط. راسلنا على scanthisitem@gmail.com وسنعيد تعيين كلمة المرور يدويًا.",
  "resetMismatch": "كلمتا المرور غير متطابقتين.",
  "resetPrompt": "أدخل البريد الإلكتروني لحسابك وسنرسل إليك رابطًا لإعادة تعيين كلمة المرور.",
  "resetSend": "أرسل رابط إعادة التعيين إلى بريدي",
  "resetSent": "إذا كان لهذا البريد حساب، فإن رابط إعادة التعيين في الطريق إليك. إذا لم يصل أي بريد خلال بضع دقائق، تحقق من الرسائل غير المرغوب فيها أو راسلنا على scanthisitem@gmail.com لإعادة تعيين يدوية.",
  "resetSuccess": "تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.",
  "resetTitle": "إعادة تعيين كلمة المرور"
 },
 "de": {
  "backToSignin": "Zurück zur Anmeldung",
  "confirmPwLbl": "Neues Passwort bestätigen",
  "errInvalidEmail": "Diese E-Mail-Adresse sieht nicht richtig aus.",
  "errOrigin": "Diese Anfrage wurde blockiert. Öffnen Sie scanthisitem.com direkt und versuchen Sie es erneut.",
  "errRateLimited": "Zu viele Versuche — warten Sie einige Minuten und versuchen Sie es erneut.",
  "errServer": "Auf unserer Seite ist etwas schiefgelaufen — bitte versuchen Sie es gleich noch einmal.",
  "forgotPw": "Passwort vergessen?",
  "newPwLbl": "Neues Passwort",
  "pwHint": "Passwörter müssen mindestens 8 Zeichen lang sein.",
  "resetGo": "Neues Passwort speichern",
  "resetInvalid": "Dieser Link zum Zurücksetzen ist ungültig oder abgelaufen. Fordern Sie auf der Anmeldeseite einen neuen an.",
  "resetManual": "Der E-Mail-Versand ist noch nicht eingerichtet, daher wurde kein Link gesendet. Schreiben Sie an scanthisitem@gmail.com, und wir setzen Ihr Passwort von Hand zurück.",
  "resetMismatch": "Die beiden Passwörter stimmen nicht überein.",
  "resetPrompt": "Geben Sie die E-Mail Ihres Kontos ein, und wir senden Ihnen einen Link zum Zurücksetzen Ihres Passworts.",
  "resetSend": "Link per E-Mail senden",
  "resetSent": "Wenn zu dieser E-Mail ein Konto gehört, ist ein Link zum Zurücksetzen unterwegs. Wenn innerhalb weniger Minuten keine E-Mail ankommt, prüfen Sie den Spam-Ordner oder schreiben Sie an scanthisitem@gmail.com für ein manuelles Zurücksetzen.",
  "resetSuccess": "Ihr Passwort wurde geändert. Melden Sie sich mit Ihrem neuen Passwort an.",
  "resetTitle": "Passwort zurücksetzen"
 },
 "en": {
  "backToSignin": "Back to sign in",
  "confirmPwLbl": "Confirm new password",
  "errInvalidEmail": "That email address does not look right.",
  "errOrigin": "This request was blocked. Open scanthisitem.com directly and try again.",
  "errRateLimited": "Too many tries — wait a few minutes and try again.",
  "errServer": "Something went wrong on our side — please try again shortly.",
  "forgotPw": "Forgot password?",
  "newPwLbl": "New password",
  "pwHint": "Passwords must be at least 8 characters.",
  "resetGo": "Set new password",
  "resetInvalid": "This reset link is invalid or has expired. Request a new one from the sign-in page.",
  "resetManual": "Email sending is not set up yet, so no link was sent. Write to scanthisitem@gmail.com and we will reset your password by hand.",
  "resetMismatch": "The two passwords do not match.",
  "resetPrompt": "Enter the email for your account and we will send you a link to reset your password.",
  "resetSend": "Email me a reset link",
  "resetSent": "If that email has an account, a reset link is on its way. If no email arrives within a few minutes, check spam or write to scanthisitem@gmail.com for a manual reset.",
  "resetSuccess": "Your password has been changed. Sign in with your new password.",
  "resetTitle": "Reset your password"
 },
 "es": {
  "backToSignin": "Volver a iniciar sesión",
  "confirmPwLbl": "Confirmar la contraseña nueva",
  "errInvalidEmail": "Esa dirección de correo no parece válida.",
  "errOrigin": "Esta solicitud fue bloqueada. Abre scanthisitem.com directamente e inténtalo de nuevo.",
  "errRateLimited": "Demasiados intentos — espera unos minutos e inténtalo de nuevo.",
  "errServer": "Algo salió mal de nuestro lado — inténtalo de nuevo en un momento.",
  "forgotPw": "¿Olvidaste tu contraseña?",
  "newPwLbl": "Contraseña nueva",
  "pwHint": "Las contraseñas deben tener al menos 8 caracteres.",
  "resetGo": "Guardar la contraseña nueva",
  "resetInvalid": "Este enlace de restablecimiento no es válido o ha caducado. Solicita uno nuevo desde la página de inicio de sesión.",
  "resetManual": "El envío de correos aún no está configurado, así que no se envió ningún enlace. Escribe a scanthisitem@gmail.com y restableceremos tu contraseña a mano.",
  "resetMismatch": "Las dos contraseñas no coinciden.",
  "resetPrompt": "Escribe el correo de tu cuenta y te enviaremos un enlace para restablecer tu contraseña.",
  "resetSend": "Enviarme el enlace por correo",
  "resetSent": "Si ese correo tiene una cuenta, un enlace de restablecimiento va en camino. Si no llega ningún correo en unos minutos, revisa el spam o escribe a scanthisitem@gmail.com para un restablecimiento manual.",
  "resetSuccess": "Tu contraseña ha cambiado. Inicia sesión con tu contraseña nueva.",
  "resetTitle": "Restablecer tu contraseña"
 },
 "fr": {
  "backToSignin": "Retour à la connexion",
  "confirmPwLbl": "Confirmer le nouveau mot de passe",
  "errInvalidEmail": "Cette adresse e-mail semble incorrecte.",
  "errOrigin": "Cette demande a été bloquée. Ouvrez directement scanthisitem.com et réessayez.",
  "errRateLimited": "Trop d'essais — attendez quelques minutes et réessayez.",
  "errServer": "Un problème est survenu de notre côté — réessayez dans un instant.",
  "forgotPw": "Mot de passe oublié ?",
  "newPwLbl": "Nouveau mot de passe",
  "pwHint": "Les mots de passe doivent comporter au moins 8 caractères.",
  "resetGo": "Enregistrer le nouveau mot de passe",
  "resetInvalid": "Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau depuis la page de connexion.",
  "resetManual": "L'envoi d'e-mails n'est pas encore configuré, aucun lien n'a donc été envoyé. Écrivez à scanthisitem@gmail.com et nous réinitialiserons votre mot de passe à la main.",
  "resetMismatch": "Les deux mots de passe ne correspondent pas.",
  "resetPrompt": "Saisissez l'e-mail de votre compte et nous vous enverrons un lien pour réinitialiser votre mot de passe.",
  "resetSend": "M'envoyer un lien par e-mail",
  "resetSent": "Si cet e-mail correspond à un compte, un lien de réinitialisation est en route. Si aucun e-mail n'arrive dans quelques minutes, vérifiez vos spams ou écrivez à scanthisitem@gmail.com pour une réinitialisation manuelle.",
  "resetSuccess": "Votre mot de passe a été modifié. Connectez-vous avec votre nouveau mot de passe.",
  "resetTitle": "Réinitialiser votre mot de passe"
 },
 "hi": {
  "backToSignin": "साइन इन पर वापस जाएँ",
  "confirmPwLbl": "नए पासवर्ड की पुष्टि करें",
  "errInvalidEmail": "यह ईमेल पता सही नहीं लग रहा।",
  "errOrigin": "यह अनुरोध रोका गया। scanthisitem.com को सीधे खोलकर फिर कोशिश करें।",
  "errRateLimited": "बहुत ज़्यादा कोशिशें — कुछ मिनट रुककर फिर कोशिश करें।",
  "errServer": "हमारी तरफ़ से कुछ गड़बड़ हुई — कृपया थोड़ी देर बाद फिर कोशिश करें।",
  "forgotPw": "पासवर्ड भूल गए?",
  "newPwLbl": "नया पासवर्ड",
  "pwHint": "पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।",
  "resetGo": "नया पासवर्ड सहेजें",
  "resetInvalid": "यह रीसेट लिंक अमान्य है या समाप्त हो गया है। साइन-इन पेज से नया लिंक माँगें।",
  "resetManual": "ईमेल भेजना अभी सेट नहीं है, इसलिए कोई लिंक नहीं भेजा गया। scanthisitem@gmail.com पर लिखें और हम आपका पासवर्ड हाथ से रीसेट कर देंगे।",
  "resetMismatch": "दोनों पासवर्ड मेल नहीं खाते।",
  "resetPrompt": "अपने खाते का ईमेल लिखें और हम आपको पासवर्ड रीसेट करने का लिंक भेजेंगे।",
  "resetSend": "रीसेट लिंक ईमेल करें",
  "resetSent": "अगर उस ईमेल पर खाता है, तो रीसेट लिंक भेजा जा रहा है। अगर कुछ मिनटों में कोई ईमेल न आए, तो स्पैम देखें या मैन्युअल रीसेट के लिए scanthisitem@gmail.com पर लिखें।",
  "resetSuccess": "आपका पासवर्ड बदल गया है। अपने नए पासवर्ड से साइन इन करें।",
  "resetTitle": "अपना पासवर्ड रीसेट करें"
 },
 "id": {
  "backToSignin": "Kembali ke halaman masuk",
  "confirmPwLbl": "Konfirmasi kata sandi baru",
  "errInvalidEmail": "Alamat email itu sepertinya tidak benar.",
  "errOrigin": "Permintaan ini diblokir. Buka scanthisitem.com secara langsung dan coba lagi.",
  "errRateLimited": "Terlalu banyak percobaan — tunggu beberapa menit dan coba lagi.",
  "errServer": "Terjadi kesalahan di pihak kami — silakan coba lagi sebentar lagi.",
  "forgotPw": "Lupa kata sandi?",
  "newPwLbl": "Kata sandi baru",
  "pwHint": "Kata sandi harus terdiri dari minimal 8 karakter.",
  "resetGo": "Simpan kata sandi baru",
  "resetInvalid": "Link reset ini tidak valid atau sudah kedaluwarsa. Minta yang baru dari halaman masuk.",
  "resetManual": "Pengiriman email belum diatur, jadi tidak ada link yang dikirim. Tulis ke scanthisitem@gmail.com dan kami akan mengatur ulang kata sandi Anda secara manual.",
  "resetMismatch": "Kedua kata sandi tidak cocok.",
  "resetPrompt": "Masukkan email akun Anda dan kami akan mengirimkan link untuk mengatur ulang kata sandi Anda.",
  "resetSend": "Kirim link reset lewat email",
  "resetSent": "Jika email itu memiliki akun, link reset sedang dikirim. Jika tidak ada email yang tiba dalam beberapa menit, periksa spam atau tulis ke scanthisitem@gmail.com untuk reset manual.",
  "resetSuccess": "Kata sandi Anda telah diubah. Masuk dengan kata sandi baru Anda.",
  "resetTitle": "Atur ulang kata sandi Anda"
 },
 "it": {
  "backToSignin": "Torna all'accesso",
  "confirmPwLbl": "Conferma la nuova password",
  "errInvalidEmail": "Quell'indirizzo e-mail non sembra corretto.",
  "errOrigin": "Questa richiesta è stata bloccata. Apri direttamente scanthisitem.com e riprova.",
  "errRateLimited": "Troppi tentativi — aspetta qualche minuto e riprova.",
  "errServer": "Qualcosa è andato storto da parte nostra — riprova tra poco.",
  "forgotPw": "Password dimenticata?",
  "newPwLbl": "Nuova password",
  "pwHint": "Le password devono avere almeno 8 caratteri.",
  "resetGo": "Salva la nuova password",
  "resetInvalid": "Questo link di reimpostazione non è valido o è scaduto. Richiedine uno nuovo dalla pagina di accesso.",
  "resetManual": "L'invio di e-mail non è ancora configurato, quindi non è stato inviato alcun link. Scrivi a scanthisitem@gmail.com e reimposteremo la tua password a mano.",
  "resetMismatch": "Le due password non coincidono.",
  "resetPrompt": "Inserisci l'e-mail del tuo account e ti invieremo un link per reimpostare la password.",
  "resetSend": "Inviami il link via e-mail",
  "resetSent": "Se quell'e-mail ha un account, un link di reimpostazione è in arrivo. Se entro pochi minuti non arriva nessuna e-mail, controlla lo spam o scrivi a scanthisitem@gmail.com per una reimpostazione manuale.",
  "resetSuccess": "La tua password è stata modificata. Accedi con la nuova password.",
  "resetTitle": "Reimposta la password"
 },
 "ja": {
  "backToSignin": "サインインに戻る",
  "confirmPwLbl": "新しいパスワード（確認）",
  "errInvalidEmail": "そのメールアドレスは正しくないようです。",
  "errOrigin": "このリクエストはブロックされました。scanthisitem.com を直接開いてもう一度お試しください。",
  "errRateLimited": "試行回数が多すぎます — 数分待ってからもう一度お試しください。",
  "errServer": "サーバー側で問題が発生しました — しばらくしてからもう一度お試しください。",
  "forgotPw": "パスワードをお忘れですか？",
  "newPwLbl": "新しいパスワード",
  "pwHint": "パスワードは8文字以上で入力してください。",
  "resetGo": "新しいパスワードを保存",
  "resetInvalid": "このリセットリンクは無効か、期限が切れています。サインインページから新しいリンクをリクエストしてください。",
  "resetManual": "メール送信がまだ設定されていないため、リンクは送信されませんでした。scanthisitem@gmail.com までご連絡いただければ、手動でパスワードをリセットします。",
  "resetMismatch": "パスワードが一致しません。",
  "resetPrompt": "アカウントのメールアドレスを入力してください。パスワードをリセットするリンクをお送りします。",
  "resetSend": "リセットリンクをメールで送る",
  "resetSent": "そのメールアドレスにアカウントがある場合、リセットリンクを送信中です。数分以内にメールが届かない場合は、迷惑メールを確認するか、scanthisitem@gmail.com までご連絡ください。手動でリセットします。",
  "resetSuccess": "パスワードが変更されました。新しいパスワードでサインインしてください。",
  "resetTitle": "パスワードをリセット"
 },
 "ko": {
  "backToSignin": "로그인으로 돌아가기",
  "confirmPwLbl": "새 비밀번호 확인",
  "errInvalidEmail": "이메일 주소가 올바르지 않은 것 같습니다.",
  "errOrigin": "이 요청이 차단되었습니다. scanthisitem.com 을 직접 열고 다시 시도하세요.",
  "errRateLimited": "시도가 너무 많습니다 — 몇 분 기다린 후 다시 시도하세요.",
  "errServer": "저희 측에서 문제가 발생했습니다 — 잠시 후 다시 시도해 주세요.",
  "forgotPw": "비밀번호를 잊으셨나요?",
  "newPwLbl": "새 비밀번호",
  "pwHint": "비밀번호는 8자 이상이어야 합니다.",
  "resetGo": "새 비밀번호 저장",
  "resetInvalid": "이 재설정 링크는 유효하지 않거나 만료되었습니다. 로그인 페이지에서 새 링크를 요청하세요.",
  "resetManual": "이메일 전송이 아직 설정되지 않아 링크가 전송되지 않았습니다. scanthisitem@gmail.com 으로 연락하시면 비밀번호를 수동으로 재설정해 드립니다.",
  "resetMismatch": "두 비밀번호가 일치하지 않습니다.",
  "resetPrompt": "계정의 이메일을 입력하시면 비밀번호를 재설정할 수 있는 링크를 보내드립니다.",
  "resetSend": "재설정 링크를 이메일로 보내기",
  "resetSent": "해당 이메일로 계정이 있으면 재설정 링크가 전송 중입니다. 몇 분 안에 이메일이 오지 않으면 스팸함을 확인하거나 scanthisitem@gmail.com 으로 연락해 수동 재설정을 요청하세요.",
  "resetSuccess": "비밀번호가 변경되었습니다. 새 비밀번호로 로그인하세요.",
  "resetTitle": "비밀번호 재설정"
 },
 "nl": {
  "backToSignin": "Terug naar inloggen",
  "confirmPwLbl": "Bevestig het nieuwe wachtwoord",
  "errInvalidEmail": "Dat e-mailadres ziet er niet goed uit.",
  "errOrigin": "Dit verzoek is geblokkeerd. Open scanthisitem.com rechtstreeks en probeer het opnieuw.",
  "errRateLimited": "Te veel pogingen — wacht enkele minuten en probeer het opnieuw.",
  "errServer": "Er ging iets mis aan onze kant — probeer het zo opnieuw.",
  "forgotPw": "Wachtwoord vergeten?",
  "newPwLbl": "Nieuw wachtwoord",
  "pwHint": "Wachtwoorden moeten minstens 8 tekens lang zijn.",
  "resetGo": "Nieuw wachtwoord opslaan",
  "resetInvalid": "Deze herstellink is ongeldig of verlopen. Vraag een nieuwe aan via de inlogpagina.",
  "resetManual": "Het versturen van e-mail is nog niet ingesteld, dus er is geen link verzonden. Schrijf naar scanthisitem@gmail.com en we stellen uw wachtwoord handmatig opnieuw in.",
  "resetMismatch": "De twee wachtwoorden komen niet overeen.",
  "resetPrompt": "Voer het e-mailadres van uw account in en we sturen u een link om uw wachtwoord opnieuw in te stellen.",
  "resetSend": "Stuur mij de link per e-mail",
  "resetSent": "Als dat e-mailadres een account heeft, is er een herstellink onderweg. Als er binnen enkele minuten geen e-mail aankomt, controleer dan uw spam of schrijf naar scanthisitem@gmail.com voor een handmatige reset.",
  "resetSuccess": "Uw wachtwoord is gewijzigd. Log in met uw nieuwe wachtwoord.",
  "resetTitle": "Stel uw wachtwoord opnieuw in"
 },
 "pl": {
  "backToSignin": "Wróć do logowania",
  "confirmPwLbl": "Potwierdź nowe hasło",
  "errInvalidEmail": "Ten adres e-mail wygląda na nieprawidłowy.",
  "errOrigin": "To żądanie zostało zablokowane. Otwórz bezpośrednio scanthisitem.com i spróbuj ponownie.",
  "errRateLimited": "Za dużo prób — odczekaj kilka minut i spróbuj ponownie.",
  "errServer": "Coś poszło nie tak po naszej stronie — spróbuj ponownie za chwilę.",
  "forgotPw": "Nie pamiętasz hasła?",
  "newPwLbl": "Nowe hasło",
  "pwHint": "Hasła muszą mieć co najmniej 8 znaków.",
  "resetGo": "Zapisz nowe hasło",
  "resetInvalid": "Ten link do resetowania jest nieprawidłowy lub wygasł. Poproś o nowy na stronie logowania.",
  "resetManual": "Wysyłka e-maili nie jest jeszcze skonfigurowana, więc żaden link nie został wysłany. Napisz na scanthisitem@gmail.com, a zresetujemy Twoje hasło ręcznie.",
  "resetMismatch": "Oba hasła nie są zgodne.",
  "resetPrompt": "Wpisz adres e-mail swojego konta, a wyślemy Ci link do zresetowania hasła.",
  "resetSend": "Wyślij mi link e-mailem",
  "resetSent": "Jeśli ten adres e-mail ma konto, link do resetowania jest już w drodze. Jeśli w ciągu kilku minut nie dotrze żaden e-mail, sprawdź spam lub napisz na scanthisitem@gmail.com, aby zresetować hasło ręcznie.",
  "resetSuccess": "Twoje hasło zostało zmienione. Zaloguj się nowym hasłem.",
  "resetTitle": "Zresetuj hasło"
 },
 "pt": {
  "backToSignin": "Voltar para entrar",
  "confirmPwLbl": "Confirmar a nova senha",
  "errInvalidEmail": "Esse endereço de e-mail não parece correto.",
  "errOrigin": "Esta solicitação foi bloqueada. Abra scanthisitem.com diretamente e tente de novo.",
  "errRateLimited": "Tentativas demais — espere alguns minutos e tente de novo.",
  "errServer": "Algo deu errado do nosso lado — tente de novo em instantes.",
  "forgotPw": "Esqueceu a senha?",
  "newPwLbl": "Nova senha",
  "pwHint": "As senhas devem ter pelo menos 8 caracteres.",
  "resetGo": "Salvar a nova senha",
  "resetInvalid": "Este link de redefinição é inválido ou expirou. Solicite um novo na página de entrada.",
  "resetManual": "O envio de e-mails ainda não está configurado, por isso nenhum link foi enviado. Escreva para scanthisitem@gmail.com e redefiniremos sua senha manualmente.",
  "resetMismatch": "As duas senhas não coincidem.",
  "resetPrompt": "Digite o e-mail da sua conta e enviaremos um link para redefinir sua senha.",
  "resetSend": "Enviar o link por e-mail",
  "resetSent": "Se esse e-mail tiver uma conta, um link de redefinição está a caminho. Se nenhum e-mail chegar em alguns minutos, verifique o spam ou escreva para scanthisitem@gmail.com para uma redefinição manual.",
  "resetSuccess": "Sua senha foi alterada. Entre com sua nova senha.",
  "resetTitle": "Redefinir sua senha"
 },
 "ru": {
  "backToSignin": "Назад ко входу",
  "confirmPwLbl": "Подтвердите новый пароль",
  "errInvalidEmail": "Этот адрес электронной почты выглядит неверно.",
  "errOrigin": "Этот запрос был заблокирован. Откройте scanthisitem.com напрямую и попробуйте снова.",
  "errRateLimited": "Слишком много попыток — подождите несколько минут и попробуйте снова.",
  "errServer": "Что-то пошло не так на нашей стороне — попробуйте ещё раз через минуту.",
  "forgotPw": "Забыли пароль?",
  "newPwLbl": "Новый пароль",
  "pwHint": "Пароль должен содержать не менее 8 символов.",
  "resetGo": "Сохранить новый пароль",
  "resetInvalid": "Эта ссылка для сброса недействительна или истекла. Запросите новую на странице входа.",
  "resetManual": "Отправка почты пока не настроена, поэтому ссылка не была отправлена. Напишите на scanthisitem@gmail.com, и мы сбросим ваш пароль вручную.",
  "resetMismatch": "Пароли не совпадают.",
  "resetPrompt": "Введите адрес электронной почты вашего аккаунта, и мы отправим вам ссылку для сброса пароля.",
  "resetSend": "Отправить ссылку на почту",
  "resetSent": "Если у этого адреса есть аккаунт, ссылка для сброса уже отправлена. Если письмо не придёт через несколько минут, проверьте спам или напишите на scanthisitem@gmail.com для ручного сброса.",
  "resetSuccess": "Ваш пароль изменён. Войдите с новым паролем.",
  "resetTitle": "Сброс пароля"
 },
 "tr": {
  "backToSignin": "Girişe geri dön",
  "confirmPwLbl": "Yeni şifreyi onaylayın",
  "errInvalidEmail": "Bu e-posta adresi doğru görünmüyor.",
  "errOrigin": "Bu istek engellendi. scanthisitem.com adresini doğrudan açıp tekrar deneyin.",
  "errRateLimited": "Çok fazla deneme — birkaç dakika bekleyip tekrar deneyin.",
  "errServer": "Bizim tarafımızda bir şeyler ters gitti — lütfen birazdan tekrar deneyin.",
  "forgotPw": "Şifrenizi mi unuttunuz?",
  "newPwLbl": "Yeni şifre",
  "pwHint": "Şifreler en az 8 karakter olmalıdır.",
  "resetGo": "Yeni şifreyi kaydet",
  "resetInvalid": "Bu sıfırlama bağlantısı geçersiz veya süresi dolmuş. Giriş sayfasından yeni bir tane isteyin.",
  "resetManual": "E-posta gönderimi henüz ayarlanmadı, bu yüzden bağlantı gönderilmedi. scanthisitem@gmail.com adresine yazın, şifrenizi elle sıfırlayalım.",
  "resetMismatch": "İki şifre birbiriyle eşleşmiyor.",
  "resetPrompt": "Hesabınızın e-postasını girin, size şifrenizi sıfırlamanız için bir bağlantı gönderelim.",
  "resetSend": "Sıfırlama bağlantısını e-postayla gönder",
  "resetSent": "Bu e-postanın bir hesabı varsa, bir sıfırlama bağlantısı yola çıktı. Birkaç dakika içinde e-posta gelmezse spam klasörünü kontrol edin veya manuel sıfırlama için scanthisitem@gmail.com adresine yazın.",
  "resetSuccess": "Şifreniz değiştirildi. Yeni şifrenizle giriş yapın.",
  "resetTitle": "Şifrenizi sıfırlayın"
 },
 "uk": {
  "backToSignin": "Назад до входу",
  "confirmPwLbl": "Підтвердьте новий пароль",
  "errInvalidEmail": "Ця адреса електронної пошти виглядає неправильною.",
  "errOrigin": "Цей запит було заблоковано. Відкрийте scanthisitem.com напряму і спробуйте ще раз.",
  "errRateLimited": "Забагато спроб — зачекайте кілька хвилин і спробуйте ще раз.",
  "errServer": "Щось пішло не так на нашому боці — спробуйте ще раз за хвилину.",
  "forgotPw": "Забули пароль?",
  "newPwLbl": "Новий пароль",
  "pwHint": "Пароль має містити щонайменше 8 символів.",
  "resetGo": "Зберегти новий пароль",
  "resetInvalid": "Це посилання для скидання недійсне або закінчилося. Запросіть нове на сторінці входу.",
  "resetManual": "Надсилання пошти ще не налаштовано, тому посилання не було надіслано. Напишіть на scanthisitem@gmail.com, і ми скинемо ваш пароль вручну.",
  "resetMismatch": "Паролі не збігаються.",
  "resetPrompt": "Введіть адресу електронної пошти вашого облікового запису, і ми надішлемо вам посилання для скидання пароля.",
  "resetSend": "Надіслати посилання на пошту",
  "resetSent": "Якщо в цієї адреси є обліковий запис, посилання для скидання вже надіслано. Якщо лист не прийде за кілька хвилин, перевірте спам або напишіть на scanthisitem@gmail.com для ручного скидання.",
  "resetSuccess": "Ваш пароль змінено. Увійдіть із новим паролем.",
  "resetTitle": "Скидання пароля"
 },
 "vi": {
  "backToSignin": "Quay lại đăng nhập",
  "confirmPwLbl": "Xác nhận mật khẩu mới",
  "errInvalidEmail": "Địa chỉ email đó có vẻ không đúng.",
  "errOrigin": "Yêu cầu này đã bị chặn. Hãy mở trực tiếp scanthisitem.com và thử lại.",
  "errRateLimited": "Quá nhiều lần thử — hãy đợi vài phút rồi thử lại.",
  "errServer": "Đã xảy ra lỗi ở phía chúng tôi — vui lòng thử lại sau ít phút.",
  "forgotPw": "Quên mật khẩu?",
  "newPwLbl": "Mật khẩu mới",
  "pwHint": "Mật khẩu phải có ít nhất 8 ký tự.",
  "resetGo": "Lưu mật khẩu mới",
  "resetInvalid": "Liên kết đặt lại này không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới từ trang đăng nhập.",
  "resetManual": "Việc gửi email chưa được thiết lập, vì vậy chưa có liên kết nào được gửi. Hãy viết thư tới scanthisitem@gmail.com và chúng tôi sẽ đặt lại mật khẩu của bạn theo cách thủ công.",
  "resetMismatch": "Hai mật khẩu không khớp.",
  "resetPrompt": "Nhập email của tài khoản và chúng tôi sẽ gửi cho bạn một liên kết để đặt lại mật khẩu.",
  "resetSend": "Gửi liên kết đặt lại qua email",
  "resetSent": "Nếu email đó có tài khoản, một liên kết đặt lại đang được gửi đi. Nếu sau vài phút không có email nào đến, hãy kiểm tra thư rác hoặc viết thư tới scanthisitem@gmail.com để đặt lại thủ công.",
  "resetSuccess": "Mật khẩu của bạn đã được thay đổi. Đăng nhập bằng mật khẩu mới.",
  "resetTitle": "Đặt lại mật khẩu của bạn"
 },
 "zh": {
  "backToSignin": "返回登录",
  "confirmPwLbl": "确认新密码",
  "errInvalidEmail": "该电子邮箱地址似乎不正确。",
  "errOrigin": "此请求已被阻止。请直接打开 scanthisitem.com 后再试。",
  "errRateLimited": "尝试次数过多 — 请等待几分钟后再试。",
  "errServer": "我们这边出了点问题 — 请稍后再试。",
  "forgotPw": "忘记密码了？",
  "newPwLbl": "新密码",
  "pwHint": "密码必须至少包含 8 个字符。",
  "resetGo": "保存新密码",
  "resetInvalid": "此重置链接无效或已过期。请在登录页面申请新链接。",
  "resetManual": "电子邮件发送尚未设置，因此没有发送链接。请写信至 scanthisitem@gmail.com，我们会手动为您重置密码。",
  "resetMismatch": "两次输入的密码不一致。",
  "resetPrompt": "输入您账户的电子邮箱，我们会向您发送重置密码的链接。",
  "resetSend": "通过电子邮件发送重置链接",
  "resetSent": "如果该邮箱有账户，重置链接正在发送中。如果几分钟内没有收到邮件，请检查垃圾邮件，或写信至 scanthisitem@gmail.com 申请手动重置。",
  "resetSuccess": "您的密码已更改。请使用新密码登录。",
  "resetTitle": "重置您的密码"
 }
};
  function parseFrag() {
    var out = {};
    try {
      var h = String(window.location.hash || "").replace(/^#/, "");
      h.split("&").forEach(function (pair) {
        var i = pair.indexOf("=");
        if (i > 0) out[pair.slice(0, i)] = decodeURIComponent(pair.slice(i + 1));
      });
    } catch (e) { /* malformed fragment: treated as no token */ }
    return out;
  }
  var frag = parseFrag();
  var token = String(frag.token || "");
  /* Language resolution (Pass 2 item 12): the query string
     is read BEFORE the scrub below — Pass 2 reproduced that
     replaceState wiped ?lang= five lines before it was read,
     so it always came back null. Precedence: the emailed
     link's #lang= fragment, then ?lang=, then the language
     the user chose in the app (persisted as sfLangV1 by
     /safe-check/), then the browser language. */
  var queryLang = "";
  try { queryLang = new URLSearchParams(window.location.search).get("lang") || ""; } catch (e) { /* noop */ }
  /* Scrub the fragment from the address bar + history BEFORE
     anything else runs (spec item 8.3). */
  try { window.history.replaceState(null, "", window.location.pathname); } catch (e) { /* noop */ }
  var savedLang = "";
  try { savedLang = String(window.localStorage.getItem("sfLangV1") || ""); } catch (e) { /* storage unavailable */ }
  /* Marcus Pass 3 hardening note: STR is a plain object, so a
     naive STR[code] lookup also matches inherited
     Object.prototype members — #lang=toString used to set
     document lang to "toString". Own-property checks only:
     STR's own keys are exactly the supported locales, so this
     doubles as the supported-locale validation. */
  function ownLocale(code) { return !!code && Object.prototype.hasOwnProperty.call(STR, code); }
  var lang = "";
  if (ownLocale(frag.lang)) lang = frag.lang;
  if (!lang && ownLocale(queryLang)) lang = queryLang;
  if (!lang && ownLocale(savedLang)) lang = savedLang;
  if (!lang) {
    var nav = String((navigator && navigator.language) || "en").slice(0, 2).toLowerCase();
    lang = ownLocale(nav) ? nav : "en";
  }
  function t(k) { return (STR[lang] && STR[lang][k]) || STR.en[k] || k; }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = t("resetTitle") + " — Scan This Item";
  document.getElementById("resetTitle").textContent = t("resetTitle");
  document.getElementById("lblPw1").textContent = t("newPwLbl");
  document.getElementById("lblPw2").textContent = t("confirmPwLbl");
  document.getElementById("btnReset").textContent = t("resetGo");
  document.getElementById("backLink").textContent = t("backToSignin");
  var msg = document.getElementById("resetMsg");
  var form = document.getElementById("resetForm");
  var btn = document.getElementById("btnReset");
  function show(text, cls) { msg.textContent = text; msg.className = "msg " + (cls || ""); }
  function errText(d) {
    var code = (d && d.errorCode) || "";
    if (code === "RATE_LIMITED") return t("errRateLimited");
    if (code === "PASSWORD_POLICY") return t("pwHint");
    if (code === "RESET_TOKEN_INVALID") return t("resetInvalid");
    if (code === "ORIGIN_DENIED") return t("errOrigin");
    return t("errServer");
  }
  if (!token) { show(t("resetInvalid"), "err"); btn.disabled = true; }
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (!token) { show(t("resetInvalid"), "err"); return; }
    var pw1 = document.getElementById("pw1").value;
    var pw2 = document.getElementById("pw2").value;
    if (pw1.length < 8 || pw1.length > 200) { show(t("pwHint"), "err"); return; }
    if (pw1 !== pw2) { show(t("resetMismatch"), "err"); return; }
    btn.disabled = true;
    fetch("/api/luna-games?sf=1", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-SF-Requested-With": "1" },
      body: JSON.stringify({ action: "sfResetComplete", token: token, password: pw1 })
    }).then(function (res) { return res.json(); }).then(function (d) {
      if (d && d.ok) {
        token = ""; /* single use: drop the closure copy at once */
        /* Pass 2 item 4A (Pass 1 item 4.4): the requesting
           browser's cached account/session state dies with
           the reset — the stale sfAcctV1 freshness window
           must not reopen the app showing the pre-reset
           account signed in. Removal only: the reset token
           is never written to storage. */
        try {
          ["sfTokenV1", "sfAcctV1", "sfAcctAtV1", "sfOfflinePackV1"].forEach(function (k) {
            window.localStorage.removeItem(k);
          });
        } catch (e) { /* storage unavailable */ }
        form.hidden = true;
        show(t("resetSuccess"), "ok");
      } else {
        btn.disabled = false;
        show(errText(d), "err");
      }
    }).catch(function () {
      btn.disabled = false;
      show(t("errServer"), "err");
    });
  });
})();
