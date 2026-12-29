<?php
$context = stream_context_create(['http' => [
    'method' => 'POST',
    'header' => 'Content-Type: application/json',
    'timeout' => 30,
    'content' => json_encode(['text' => 'Good morning!', 'from' => 'en', 'to' => 'es'])
]]);
$port = (int)($argv[1] ?? 8080);
$result = file_get_contents("http://127.0.0.1:{$port}/translate", false, $context);
if ($result === false) exit(1);
echo json_decode($result, true, 512, JSON_THROW_ON_ERROR)['translation'], PHP_EOL;
