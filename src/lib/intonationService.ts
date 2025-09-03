// src/lib/intonationService.ts
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import { PassThrough } from 'stream';

const azureSpeechKey = process.env.AZURE_SPEECH_API_KEY;
const azureSpeechRegion = process.env.AZURE_SPEECH_REGION;

if (!azureSpeechKey || !azureSpeechRegion) {
  console.warn('Azure Speech API key or region is not set. Intonation scoring will be disabled.');
}

export interface IntonationResult {
  pronunciationScore: number;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  prosodyScore: number; // This includes intonation, stress, rhythm
}

export async function analyzeIntonation(audioBuffer: Buffer, referenceText: string): Promise<IntonationResult | null> {
  if (!azureSpeechKey || !azureSpeechRegion) {
    return null;
  }

  const speechConfig = sdk.SpeechConfig.fromSubscription(azureSpeechKey, azureSpeechRegion);
  
  // Create a push stream from the audio buffer
  const pushStream = sdk.AudioInputStream.createPushStream();
  pushStream.write(audioBuffer);
  pushStream.close();

  const audioConfig = sdk.AudioConfig.fromStreamInput(pushStream);

  const pronunciationAssessmentConfig = new sdk.PronunciationAssessmentConfig(
    referenceText,
    sdk.PronunciationAssessmentGradingSystem.HundredMark,
    sdk.PronunciationAssessmentGranularity.Phoneme,
    true
  );
  pronunciationAssessmentConfig.enableProsodyAssessment = true;

  const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
  recognizer.pronunciationAssessmentConfig = pronunciationAssessmentConfig;

  return new Promise((resolve, reject) => {
    recognizer.recognizeOnceAsync(result => {
      if (result.reason === sdk.ResultReason.RecognizedSpeech) {
        const pronunciationResult = sdk.PronunciationAssessmentResult.fromResult(result);
        
        const intonationData: IntonationResult = {
          pronunciationScore: pronunciationResult.pronunciationScore,
          accuracyScore: pronunciationResult.accuracyScore,
          fluencyScore: pronunciationResult.fluencyScore,
          completenessScore: pronunciationResult.completenessScore,
          prosodyScore: pronunciationResult.prosodyScore,
        };
        
        recognizer.close();
        resolve(intonationData);
      } else {
        recognizer.close();
        console.error(`Azure Speech Recognition Error: ${result.errorDetails}`);
        reject(new Error(`Speech recognition failed: ${result.errorDetails}`));
      }
    }, error => {
      recognizer.close();
      console.error(`Azure SDK Error: ${error}`);
      reject(new Error(`An error occurred with the Azure Speech SDK: ${error}`));
    });
  });
}
