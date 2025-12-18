import { useState, useCallback, useRef } from 'react'

/**
 * Custom hook for AI chat with smart math calculator
 * Supports Groq API when valid key is provided
 */
// Get API key from environment variable or use empty string
const DEFAULT_GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY || ''

export default function useAIChat({
  apiKey = DEFAULT_GROQ_KEY,
  systemPrompt = 'You are a friendly, patient AI tutor. Explain concepts clearly. Always calculate math and give exact answers.',
  maxTokens = 1024,
  temperature = 0.7
}) {
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [emotion, setEmotion] = useState('neutral')
  const [currentApiKey, setCurrentApiKey] = useState(apiKey || DEFAULT_GROQ_KEY)
  const abortControllerRef = useRef(null)

  // Detect emotion
  const detectEmotion = useCallback((text) => {
    const lower = text.toLowerCase()
    if (lower.includes('great') || lower.includes('!') || lower.includes('correct') || lower.includes('=')) return 'happy'
    if (lower.includes('think') || lower.includes('let me')) return 'thinking'
    if (lower.includes('sorry') || lower.includes('error')) return 'concerned'
    return 'neutral'
  }, [])

  // Smart math calculator
  const calculateMath = useCallback((expression) => {
    try {
      // Clean the expression
      let expr = expression
        .replace(/what\s*(is|'s)?\s*/gi, '')
        .replace(/calculate\s*/gi, '')
        .replace(/×/g, '*')
        .replace(/x(?=\d)/gi, '*')
        .replace(/÷/g, '/')
        .replace(/into/gi, '*')
        .replace(/plus/gi, '+')
        .replace(/minus/gi, '-')
        .replace(/times/gi, '*')
        .replace(/divided\s*by/gi, '/')
        .replace(/[^\d+\-*/().]/g, '')
        .trim()
      
      if (!expr || !/[\d]/.test(expr)) return null
      
      // Safe evaluation
      const result = Function('"use strict"; return (' + expr + ')')()
      
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        return { expression: expr, result: result }
      }
    } catch (e) {
      console.log('Math parse error:', e)
    }
    return null
  }, [])

  // Smart local response
  const getLocalResponse = useCallback((userMessage) => {
    const msg = userMessage.toLowerCase().trim()
    
    // Try math calculation first
    const mathResult = calculateMath(userMessage)
    if (mathResult) {
      const { expression, result } = mathResult
      const formatted = Number.isInteger(result) ? result : result.toFixed(2)
      return `The answer is **${formatted}**! 🎉\n\nCalculation: ${expression} = ${formatted}\n\nGreat math question! Would you like to try another?`
    }

    // Greetings
    if (msg.includes('hello') || msg.includes('hi') || msg.match(/^hey/) || msg.includes('how are you')) {
      return "Hello! I'm doing wonderful, thank you for asking! 😊\n\nI'm your AI tutor, ready to help you learn! You can:\n• Ask math questions: \"What is 25 × 4?\"\n• Ask about any topic\n• Get explanations\n\nWhat would you like to learn today?"
    }
    
    // What can you do
    if (msg.includes('what can you') || msg.includes('help me')) {
      return "I can help you with lots of things! 📚\n\n**Math:** Ask me any calculation!\n• \"What is 156 + 289?\"\n• \"Calculate 45 × 12\"\n• \"100 - 37 + 50\"\n\n**Learning:** Ask about any subject!\n\nTry asking me a math question!"
    }
    
    // Thank you
    if (msg.includes('thank')) {
      return "You're very welcome! 😊 I'm always happy to help. Feel free to ask me anything else!"
    }
    
    // Default
    return "I'd love to help you! 🤔\n\nTry asking me:\n• A math question: \"What is 50 + 75?\"\n• About a topic you want to learn\n\nWhat would you like to know?"
  }, [calculateMath])

  // Call Groq API
  const callGroqAPI = async (userMessage, history) => {
    const key = currentApiKey?.trim()
    if (!key || key.length < 20) {
      console.log('⚠️ No valid API key')
      return null
    }
    
    try {
      console.log('🤖 Calling Groq with key:', key.substring(0, 10) + '...')
      
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: systemPrompt },
            ...history.slice(-10),
            { role: 'user', content: userMessage }
          ],
          max_tokens: maxTokens,
          temperature: temperature
        }),
        signal: abortControllerRef.current?.signal
      })
      
      if (response.ok) {
        const data = await response.json()
        const content = data.choices?.[0]?.message?.content
        if (content) {
          console.log('✅ Groq response received!')
          return content
        }
      } else {
        console.log('❌ Groq API error:', response.status)
      }
    } catch (e) {
      console.log('❌ Groq error:', e.message)
    }
    return null
  }

  // Send message
  const sendMessage = useCallback(async (userMessage) => {
    if (!userMessage.trim()) return null
    
    setIsLoading(true)
    setError(null)
    
    const newUserMessage = { role: 'user', content: userMessage }
    setMessages(prev => [...prev, newUserMessage])
    
    try {
      abortControllerRef.current = new AbortController()
      
      // Try API first if key exists
      let assistantResponse = await callGroqAPI(userMessage, messages)
      
      // Fallback to smart local response
      if (!assistantResponse) {
        console.log('🧮 Using smart local response')
        assistantResponse = getLocalResponse(userMessage)
      }
      
      const detectedEmotion = detectEmotion(assistantResponse)
      setEmotion(detectedEmotion)
      
      setMessages(prev => [...prev, { role: 'assistant', content: assistantResponse }])
      setIsLoading(false)
      
      return { response: assistantResponse, emotion: detectedEmotion }
      
    } catch (err) {
      if (err.name === 'AbortError') {
        setIsLoading(false)
        return null
      }
      
      const fallback = getLocalResponse(userMessage)
      setMessages(prev => [...prev, { role: 'assistant', content: fallback }])
      setIsLoading(false)
      return { response: fallback, emotion: 'neutral' }
    }
  }, [currentApiKey, systemPrompt, messages, maxTokens, temperature, getLocalResponse, detectEmotion])

  const setApiKey = useCallback((key) => {
    setCurrentApiKey(key)
  }, [])

  const cancelRequest = useCallback(() => {
    abortControllerRef.current?.abort()
  }, [])

  const clearHistory = useCallback(() => {
    setMessages([])
    setError(null)
    setEmotion('neutral')
  }, [])

  return {
    messages,
    isLoading,
    error,
    emotion,
    sendMessage,
    cancelRequest,
    clearHistory,
    setApiKey,
    hasApiKey: currentApiKey && currentApiKey.length > 20
  }
}
