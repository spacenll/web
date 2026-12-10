<?php
// وسيط API بين index.html وGoogle Apps Script. ضع رابط نشر Web App مكان القيمة أدناه.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$SCRIPT_URL = 'PUT_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE';

function respond($code, $payload) {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'طريقة الطلب غير مسموحة.']);
}

// قبول الطلب من نفس الموقع فقط عند توافر Origin؛ كما نرفض النماذج التقليدية غير JSON.
$host = strtolower($_SERVER['HTTP_HOST'] ?? '');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    $originHost = strtolower(parse_url($origin, PHP_URL_HOST) ?? '');
    if ($originHost !== '' && $host !== '' && $originHost !== $host) {
        respond(403, ['ok' => false, 'error' => 'مصدر الطلب غير مسموح.']);
    }
}
$contentType = strtolower($_SERVER['CONTENT_TYPE'] ?? '');
if (strpos($contentType, 'application/json') !== 0) {
    respond(415, ['ok' => false, 'error' => 'صيغة الطلب غير مدعومة.']);
}

if (strpos($SCRIPT_URL, 'PUT_YOUR_') === 0) {
    respond(500, ['ok' => false, 'error' => 'يجب وضع رابط Google Apps Script داخل ملف api.php أولاً.']);
}

$body = file_get_contents('php://input');
$data = json_decode($body, true);
if (!is_array($data) || !in_array($data['action'] ?? '', ['list', 'save'], true) || empty($data['pin'])) {
    respond(400, ['ok' => false, 'error' => 'بيانات الطلب غير مكتملة.']);
}

if (!function_exists('curl_init')) {
    respond(500, ['ok' => false, 'error' => 'استضافة الموقع لا تفعّل مكتبة PHP cURL المطلوبة. اطلب تفعيلها من شركة الاستضافة.']);
}

$ch = curl_init($SCRIPT_URL);
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $body,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_MAXREDIRS => 5,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_TIMEOUT => 35,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2
]);
$response = curl_exec($ch);
$curlError = curl_error($ch);
$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($response === false) {
    respond(502, ['ok' => false, 'error' => 'تعذر الاتصال بخدمة Google: ' . $curlError]);
}
$result = json_decode($response, true);
if (!is_array($result)) {
    respond(502, ['ok' => false, 'error' => 'وصل رد غير مفهوم من Google Apps Script. تحقق من رابط النشر وصلاحياته.']);
}
if ($httpCode >= 400) {
    respond(502, ['ok' => false, 'error' => $result['error'] ?? 'فشل الاتصال بخدمة Google.']);
}
http_response_code(200);
echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
