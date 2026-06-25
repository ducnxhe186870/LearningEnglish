/** CEFR proficiency levels assigned to extracted vocabulary. */
export enum CefrLevel {
  A1 = "A1",
  A2 = "A2",
  B1 = "B1",
  B2 = "B2",
  C1 = "C1",
  C2 = "C2",
}

/** Parts of speech used when classifying a word. */
export enum PartOfSpeech {
  Noun = "noun",
  Verb = "verb",
  Adjective = "adjective",
  Adverb = "adverb",
  Pronoun = "pronoun",
  Preposition = "preposition",
  Conjunction = "conjunction",
  Interjection = "interjection",
  Determiner = "determiner",
}

/** File kinds accepted by the Upload service. */
export enum FileType {
  Image = "image",
  Pdf = "pdf",
  Docx = "docx",
  Pptx = "pptx",
}

/** Processing status for an upload / analysis pipeline record. */
export enum ProcessingStatus {
  Pending = "pending",
  Processing = "processing",
  Done = "done",
  Failed = "failed",
}
