import { NextResponse } from 'next/server';

// Define a timeout for the fetch operation (in ms)
const FETCH_TIMEOUT = 10000;
// Maximum allowed image size (in bytes) - 5MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// Helper to create a timeout promise
function timeout(ms: number) {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Request timeout')), ms)
  );
}

// Helper to validate URL is HTTPS and not pointing to internal/local resources
function isValidImageUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString);
    
    // Only allow HTTPS
    if (url.protocol !== 'https:') {
      return false;
    }
    
    // Block internal IP ranges and localhost
    const hostname = url.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.16.') ||
      hostname.startsWith('172.17.') ||
      hostname.startsWith('172.18.') ||
      hostname.startsWith('172.19.') ||
      hostname.startsWith('172.20.') ||
      hostname.startsWith('172.21.') ||
      hostname.startsWith('172.22.') ||
      hostname.startsWith('172.23.') ||
      hostname.startsWith('172.24.') ||
      hostname.startsWith('172.25.') ||
      hostname.startsWith('172.26.') ||
      hostname.startsWith('172.27.') ||
      hostname.startsWith('172.28.') ||
      hostname.startsWith('172.29.') ||
      hostname.startsWith('172.30.') ||
      hostname.startsWith('172.31.') ||
      hostname.startsWith('169.254.')
    ) {
      return false;
    }
    
    return true;
  } catch {
    return false;
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');
    
    if (!imageUrl) {
      return new NextResponse('Missing url parameter', { status: 400 });
    }
    
    // Validate the URL
    if (!isValidImageUrl(imageUrl)) {
      return new NextResponse('Invalid or unsafe URL', { status: 400 });
    }
    
    // Fetch the image with timeout and size limit
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
    
    const response = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        // We want to get the image as-is, so don't set Accept to */*
        // but we can set a reasonable user-agent
        'User-Agent': 'h-charts-org-app/1.0'
      }
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      return new NextResponse(`Failed to fetch image: ${response.status}`, { status: response.status });
    }
    
    // Check content-type
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      return new NextResponse('URL does not point to an image', { status: 400 });
    }
    
    // Check content-length if available
    const contentLength = response.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_IMAGE_SIZE) {
      return new NextResponse('Image too large', { status: 400 });
    }
    
    // Convert response to buffer with size limit
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_IMAGE_SIZE) {
      return new NextResponse('Image too large', { status: 400 });
    }
    
    // Return the image with appropriate headers
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        // Allow cross-origin access from any domain (since we control the proxy)
        'Access-Control-Allow-Origin': '*',
        // Cache for 1 hour (adjust as needed)
        'Cache-Control': 'public, max-age=3600, immutable'
      }
    });
  } catch (error: any) {
    console.error('Proxy image error:', error);
    if (error.name === 'AbortError') {
      return new NextResponse('Request timeout', { status: 408 });
    }
    return new NextResponse('Internal server error', { status: 500 });
  }
}