@php($rtl = preg_match('/\p{Arabic}/u', $body))
<!DOCTYPE html>
<html dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px;background:#f5f5f4;font-family:Arial,sans-serif;color:#1c1917;">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:8px;padding:32px;font-size:16px;line-height:1.6;">
{!! preg_replace('~https?://[^\s<]+~', '<a href="$0" style="color:#1d4ed8;">$0</a>', nl2br(e($body))) !!}
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #e7e5e4;font-size:13px;color:#57534e;">
{{ $conference->acronym }} · <a href="{{ url($conference->path()) }}" style="color:#57534e;">{{ url($conference->path()) }}</a>
</p>
</div>
</body>
</html>
