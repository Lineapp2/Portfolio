<?php
declare(strict_types=1);

function respond(int $status, string $message): void
{
    http_response_code($status);
    header('Cache-Control: no-store');
    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['sent' => $status === 200, 'message' => $message], JSON_UNESCAPED_UNICODE);
    } else {
        header('Content-Type: text/plain; charset=utf-8');
        echo $message;
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, 'Brug kontaktformularen på portfolioet.');
}

$name = $_POST['name'] ?? '';
$email = $_POST['email'] ?? '';
$message = $_POST['message'] ?? '';
if (!is_string($name) || !is_string($email) || !is_string($message)) {
    respond(422, 'Kontrollér navn, mailadresse og besked.');
}
$name = trim($name);
$email = trim($email);
$message = trim($message);
if ($name === '' || strlen($name) > 480 || $message === '' || strlen($message) > 20000 ||
    strlen($email) > 254 || strpbrk($email, "\r\n") !== false || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, 'Kontrollér navn, mailadresse og besked.');
}

$unavailable = 'Formularen kunne ikke sende beskeden lige nu.';
$configPath = dirname($_SERVER['DOCUMENT_ROOT']) . '/portfolio-mail.php';
if (!is_readable($configPath) || !extension_loaded('curl') || !in_array('smtp', curl_version()['protocols'], true)) {
    respond(503, $unavailable);
}
$config = require $configPath;
$sender = $config['username'] ?? '';
$password = $config['password'] ?? '';
if (!is_string($sender) || !filter_var($sender, FILTER_VALIDATE_EMAIL) || !is_string($password) || $password === '') {
    respond(503, $unavailable);
}

session_start();
if (time() - ($_SESSION['portfolio_mail_last_attempt'] ?? 0) < 30) {
    session_write_close();
    respond(429, 'Vent 30 sekunder, før du prøver igen.');
}
$_SESSION['portfolio_mail_last_attempt'] = time();
session_write_close();

$recipient = 'linea_0610@yahoo.dk';
$body = "Navn: {$name}\nMail: {$email}\n\n{$message}";
$headers = [
    'Date: ' . date(DATE_RFC2822),
    "From: <{$sender}>",
    "To: <{$recipient}>",
    "Reply-To: <{$email}>",
    'Subject: Besked fra dit portfolio',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64'
];
$payload = fopen('php://temp', 'w+b');
fwrite($payload, implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($body)));
rewind($payload);

$smtp = curl_init('smtp://websmtp.simply.com:587');
curl_setopt_array($smtp, [
    CURLOPT_USE_SSL => CURLUSESSL_ALL,
    CURLOPT_USERNAME => $sender,
    CURLOPT_PASSWORD => $password,
    CURLOPT_MAIL_FROM => $sender,
    CURLOPT_MAIL_RCPT => [$recipient],
    CURLOPT_UPLOAD => true,
    CURLOPT_INFILE => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT => 15
]);
$accepted = curl_exec($smtp) !== false;
curl_close($smtp);
fclose($payload);
respond($accepted ? 200 : 502, $accepted ? 'Tak for din besked!' : $unavailable);
