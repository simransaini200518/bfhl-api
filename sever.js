const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuration
const CHITKARA_EMAIL = "simran1055.be23@chitkara.edu.in";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Utility Functions
function calculateFibonacci(n) {
  if (typeof n !== 'number' || n < 0 || !Number.isInteger(n)) {
    throw new Error('Invalid input: n must be a non-negative integer');
  }
  const fib = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) fib.push(0);
    else if (i === 1) fib.push(1);
    else fib.push(fib[i - 1] + fib[i - 2]);
  }
  return fib;
}

function getPrimes(arr) {
  if (!Array.isArray(arr)) {
    throw new Error('Invalid input: must be an array');
  }
  
  const isPrime = (num) => {
    if (num <= 1) return false;
    if (num <= 3) return true;
    if (num % 2 === 0 || num % 3 === 0) return false;
    for (let i = 5; i * i <= num; i += 6) {
      if (num % i === 0 || num % (i + 2) === 0) return false;
    }
    return true;
  };

  return arr.filter(num => isPrime(num)).sort((a, b) => a - b);
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function calculateHCF(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error('Invalid input: must be a non-empty array');
  }
  return arr.reduce((acc, num) => gcd(acc, num));
}

function calculateLCM(arr) {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw new Error('Invalid input: must be a non-empty array');
  }
  
  const lcm = (a, b) => (a * b) / gcd(a, b);
  return arr.reduce((acc, num) => lcm(acc, num));
}

async function getAIResponse(question) {
  if (typeof question !== 'string' || question.trim().length === 0) {
    throw new Error('Invalid input: question must be a non-empty string');
  }

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            parts: [
              {
                text: `Answer this question with a SINGLE WORD only: ${question}`
              }
            ]
          }
        ]
      },
      { timeout: 10000 }
    );

    const answer = response.data.candidates[0].content.parts[0].text.trim();
    return answer.split(/\s+/)[0]; // Get first word only
  } catch (error) {
    console.error('AI API Error:', error.message);
    throw new Error('AI service unavailable');
  }
}

// Validation Middleware
function validateRequest(req, res, next) {
  const body = req.body;
  
  if (!body || typeof body !== 'object') {
    return res.status(400).json({
      is_success: false,
      official_email: CHITKARA_EMAIL,
      error: 'Invalid request body'
    });
  }

  const allowedKeys = ['fibonacci', 'prime', 'lcm', 'hcf', 'AI'];
  const providedKeys = Object.keys(body).filter(key => allowedKeys.includes(key));

  if (providedKeys.length === 0) {
    return res.status(400).json({
      is_success: false,
      official_email: CHITKARA_EMAIL,
      error: 'Request must contain one of: fibonacci, prime, lcm, hcf, AI'
    });
  }

  if (providedKeys.length > 1) {
    return res.status(400).json({
      is_success: false,
      official_email: CHITKARA_EMAIL,
      error: 'Request must contain exactly one key'
    });
  }

  next();
}

// Routes
app.get('/health', (req, res) => {
  try {
    res.status(200).json({
      is_success: true,
      official_email: CHITKARA_EMAIL,
      message: 'API is running successfully'
    });
  } catch (error) {
    res.status(500).json({
      is_success: false,
      official_email: CHITKARA_EMAIL,
      error: 'Internal server error'
    });
  }
});

app.post('/bfhl', validateRequest, async (req, res) => {
  try {
    const body = req.body;

    if (body.fibonacci !== undefined) {
      const result = calculateFibonacci(body.fibonacci);
      return res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL,
        data: result
      });
    }

    if (body.prime !== undefined) {
      const result = getPrimes(body.prime);
      return res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL,
        data: result
      });
    }

    if (body.lcm !== undefined) {
      const result = calculateLCM(body.lcm);
      return res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL,
        data: result
      });
    }

    if (body.hcf !== undefined) {
      const result = calculateHCF(body.hcf);
      return res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL,
        data: result
      });
    }

    if (body.AI !== undefined) {
      const result = await getAIResponse(body.AI);
      return res.status(200).json({
        is_success: true,
        official_email: CHITKARA_EMAIL,
        data: result
      });
    }

  } catch (error) {
    console.error('Error:', error.message);
    
    let statusCode = 400;
    if (error.message.includes('AI service')) {
      statusCode = 503;
    }

    return res.status(statusCode).json({
      is_success: false,
      official_email: CHITKARA_EMAIL,
      error: error.message || 'Processing failed'
    });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    is_success: false,
    official_email: CHITKARA_EMAIL,
    error: 'Endpoint not found'
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({
    is_success: false,
    official_email: CHITKARA_EMAIL,
    error: 'Internal server error'
  });
});

const PORT = process.env.PORT;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
