# =============================================================================
# BETHEL — brand asset derivation
#
# Inputs : G:\BethelApp\aperireLogo.jpg  (original, never modified)
# Outputs: public/brand/aperire-crest.png  (transparent background)
#          public/brand/aperire-logo-original.jpg (byte-for-byte copy)
#          public/icons/*.png, public/favicon.ico
#
# Why this exists: the supplied logo is a 640x640 JPEG on a flat white
# background. A white box on a navy splash looks broken, so we derive a
# transparent crest by flood-filling the *connected* background only — a naive
# white-to-alpha conversion would also erase the white lettering inside the
# navy ribbon.
#
# This is a background removal, NOT a redesign. The artwork is untouched.
# A text-free mark for small sizes is still pending ministry approval (D-03).
#
# Run: powershell -ExecutionPolicy Bypass -File scripts/brand-assets.ps1
# =============================================================================

Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class BethelBrand
{
    // Removes the background connected to the image border, within tolerance.
    public static Bitmap RemoveBackground(string path, int tolerance)
    {
        using (var src = new Bitmap(path))
        {
            int w = src.Width, h = src.Height;
            var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
            var rect = new Rectangle(0, 0, w, h);
            var sdata = src.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            var ddata = dst.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);

            int stride = sdata.Stride;
            byte[] buffer = new byte[stride * h];
            Marshal.Copy(sdata.Scan0, buffer, 0, buffer.Length);

            bool[] background = new bool[w * h];
            var queue = new Queue<int>();
            int limit = 255 - tolerance;

            Action<int, int> consider = (x, y) =>
            {
                int idx = y * w + x;
                if (background[idx]) return;
                int off = y * stride + x * 4;
                if (buffer[off] >= limit && buffer[off + 1] >= limit && buffer[off + 2] >= limit)
                {
                    background[idx] = true;
                    queue.Enqueue(idx);
                }
            };

            for (int x = 0; x < w; x++) { consider(x, 0); consider(x, h - 1); }
            for (int y = 0; y < h; y++) { consider(0, y); consider(w - 1, y); }

            while (queue.Count > 0)
            {
                int idx = queue.Dequeue();
                int x = idx % w, y = idx / w;
                if (x > 0) consider(x - 1, y);
                if (x < w - 1) consider(x + 1, y);
                if (y > 0) consider(x, y - 1);
                if (y < h - 1) consider(x, y + 1);
            }

            byte[] outBuffer = new byte[stride * h];
            for (int y = 0; y < h; y++)
            {
                for (int x = 0; x < w; x++)
                {
                    int off = y * stride + x * 4;
                    int idx = y * w + x;
                    // GDI+ 32bppArgb is BGRA in memory: copy channels in place
                    // and only replace the alpha byte.
                    outBuffer[off] = buffer[off];
                    outBuffer[off + 1] = buffer[off + 1];
                    outBuffer[off + 2] = buffer[off + 2];
                    outBuffer[off + 3] = background[idx] ? (byte)0 : (byte)255;
                }
            }

            Marshal.Copy(outBuffer, 0, ddata.Scan0, outBuffer.Length);
            src.UnlockBits(sdata);
            dst.UnlockBits(ddata);
            return dst;
        }
    }

    // Composes the crest on a solid background at a given width ratio.
    public static Bitmap Compose(Bitmap crest, int size, string background, double ratio)
    {
        var canvas = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(canvas))
        {
            Color bg = (background == "transparent" || background == "#00000000")
                ? Color.Transparent
                : ColorTranslator.FromHtml(background);
            g.Clear(bg);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;

            int target = (int)Math.Round(size * ratio);
            int offset = (size - target) / 2;
            g.DrawImage(crest, new Rectangle(offset, offset, target, target));
        }
        return canvas;
    }

    public static void SavePng(Bitmap bitmap, string path)
    {
        bitmap.Save(path, ImageFormat.Png);
    }

    public static void SaveJpeg(Bitmap bitmap, string path, long quality)
    {
        var codec = GetEncoder(ImageFormat.Jpeg);
        using (var parameters = new EncoderParameters(1))
        {
            parameters.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, quality);
            bitmap.Save(path, codec, parameters);
        }
    }

    private static ImageCodecInfo GetEncoder(ImageFormat format)
    {
        foreach (var codec in ImageCodecInfo.GetImageEncoders())
        {
            if (codec.FormatID == format.Guid) return codec;
        }
        throw new InvalidOperationException("No encoder for " + format);
    }

    // The artwork contains its own white plate behind the globe, so a plain
    // transparent crest on navy reads as a white blob. A deliberate white disc
    // merges with that plate and makes the icon look composed rather than broken.
    public static Bitmap ComposeBadge(Bitmap crest, int size, string background, double crestRatio, double plateRatio)
    {
        var canvas = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(canvas))
        {
            g.Clear(ColorTranslator.FromHtml(background));
            g.SmoothingMode = SmoothingMode.AntiAlias;

            int plate = (int)Math.Round(size * plateRatio);
            int plateOffset = (size - plate) / 2;
            using (var brush = new SolidBrush(Color.White))
            {
                g.FillEllipse(brush, plateOffset, plateOffset, plate, plate);
            }

            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;

            int target = (int)Math.Round(size * crestRatio);
            int offset = (size - target) / 2;
            g.DrawImage(crest, new Rectangle(offset, offset, target, target));
        }
        return canvas;
    }

    public static void SaveIco(Bitmap bitmap, string path)
    {
        IntPtr handle = bitmap.GetHicon();
        try
        {
            using (var icon = Icon.FromHandle(handle))
            using (var stream = System.IO.File.Create(path))
            {
                icon.Save(stream);
            }
        }
        finally
        {
            DestroyIcon(handle);
        }
    }

    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    private static extern bool DestroyIcon(IntPtr handle);
}
"@

$root = Split-Path -Parent $PSScriptRoot
$source = Join-Path $root "aperireLogo.jpg"

if (-not (Test-Path $source)) {
  throw "Original logo not found at $source"
}

$brandDir = Join-Path $root "public\brand"
$iconDir = Join-Path $root "public\icons"
New-Item -ItemType Directory -Force -Path $brandDir | Out-Null
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

Copy-Item $source (Join-Path $brandDir "aperire-logo-original.jpg") -Force

$crest = [BethelBrand]::RemoveBackground($source, 14)
[BethelBrand]::SavePng($crest, (Join-Path $brandDir "aperire-crest.png"))

# Transparent-background icons (logo only). Uses the crest with its connected
# white background removed; the artwork's internal white plate is preserved.
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 1024, "#00000000", 1.0), (Join-Path $iconDir "icon-1024.png"))
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 512, "#00000000", 1.0), (Join-Path $iconDir "icon-512.png"))
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 192, "#00000000", 1.0), (Join-Path $iconDir "icon-192.png"))
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 180, "#00000000", 1.0), (Join-Path $iconDir "apple-touch-icon.png"))
# Maskable: keep artwork inside the safe circle on a transparent canvas.
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 512, "#00000000", 0.80), (Join-Path $iconDir "maskable-512.png"))

$faviconSource = [BethelBrand]::Compose($crest, 64, "#00000000", 1.0)
[BethelBrand]::SaveIco($faviconSource, (Join-Path $root "public\favicon.ico"))

# Splash asset: transparent crest PNG sized for fast first paint.
[BethelBrand]::SavePng([BethelBrand]::Compose($crest, 560, "#00000000", 1.0), (Join-Path $brandDir "splash-logo.png"))

$crest.Dispose()
$faviconSource.Dispose()

Get-ChildItem $brandDir, $iconDir, (Join-Path $root "public\favicon.ico") |
  Select-Object Name, Length |
  Format-Table -AutoSize
