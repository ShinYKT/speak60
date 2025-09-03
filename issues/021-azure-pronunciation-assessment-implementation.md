---
title: "[Feature] Implement Pronunciation Scoring with Azure Pronunciation Assessment"
labels: ["feature", "backend", "api", "enhancement"]
assignees: ""
---

## 1. Background

To provide users with high-quality, detailed feedback on their English pronunciation, we are upgrading our scoring engine. The initial plan of using Google STT combined with a custom-developed algorithm will be replaced by **Azure's Pronunciation Assessment API**.

This service is specialized for pronunciation analysis and provides rich feedback, including scores for accuracy, fluency, intonation, and even phoneme-level errors. This implementation is critical for delivering the core value of our service and enabling future premium features like "Advanced Pronunciation Analysis" and "Weak Point Drill".

## 2. Objective

Create a backend endpoint that receives an audio file and reference text from the client, sends them to the Azure Pronunciation Assessment API, and returns a structured JSON response with the detailed assessment results.

## 3. Technical Requirements

### Environment Variables

- The necessary API credentials, `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION`, should be available in the `.env.local` file. Please verify their existence and load them securely into your server-side environment. **Do not expose these keys to the client-side.**

### API Endpoint

- Create a new server-side endpoint, for example, `POST /api/score-pronunciation`. This can be implemented as a Next.js API Route or a Supabase Edge Function.
- The endpoint must accept:
    - `audio`: The user's recorded audio file (e.g., in WAV format).
    - `referenceText`: The correct phrase the user was supposed to say.

### Core Logic

- Use the official **Azure Speech SDK for JavaScript (`microsoft-cognitiveservices-speech-sdk`)** to interact with the Azure API.
- Configure the `PronunciationAssessmentConfig` to request the following results:
    - Granularity: `Phoneme`
    - Enable `Prosody`, `Fluency`, and `Accuracy` scores.
- The function should process the audio and receive the detailed JSON result from Azure.
- Parse the result from Azure to extract the key metrics needed by the frontend. The structure of the response should be simple and clear.

### Response Payload

- The endpoint should return a structured JSON object to the client. Example structure:

```json
{
  "status": "success",
  "pronunciationScore": 85, // Overall score for pronunciation
  "accuracyScore": 90,
  "fluencyScore": 80,
  "prosodyScore": 88, // Intonation score
  "words": [
    {
      "word": "Hello",
      "accuracyScore": 95,
      "errorType": "None"
    },
    {
      "word": "werld", // Mispronounced word from STT
      "accuracyScore": 40,
      "errorType": "Mispronunciation",
      "phonemes": [
        // Phoneme-level feedback for this word
        { "phoneme": "W", "accuracyScore": 90 },
        { "phoneme": "ER", "accuracyScore": 30 },
        { "phoneme": "L", "accuracyScore": 90 },
        { "phoneme": "D", "accuracyScore": 85 }
      ]
    }
  ]
}
```

### Error Handling

- Implement robust error handling for cases such as:
    - Invalid or missing audio/reference text.
    - Failures in the Azure API call.
    - Network issues.
- Return appropriate error messages and status codes.

## 4. Acceptance Criteria

- [ ] The new API endpoint (`/api/score-pronunciation`) is created and functional.
- [ ] The endpoint correctly receives audio and text data from a client.
- [ ] The endpoint successfully communicates with the Azure Pronunciation Assessment API using the credentials from `.env.local`.
- [ ] The detailed JSON response from Azure is correctly parsed into the simplified format specified above.
- [ ] The simplified scoring data is successfully returned to the client.
- [ ] The implementation is secure, with API keys properly handled on the server-side.

## 5. Resources

- **Azure Pronunciation Assessment Documentation:** [https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment?pivots=programming-language-javascript](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment?pivots=programming-language-javascript)
- **Azure Speech SDK (JavaScript):** [https://www.npmjs.com/package/microsoft-cognitiveservices-speech-sdk](https://www.npmjs.com/package/microsoft-cognitiveservices-speech-sdk)
