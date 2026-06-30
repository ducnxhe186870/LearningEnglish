import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class CreateTopicDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateVocabularyDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  word?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  ipa?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  vietnameseMeaning?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  exampleSentence?: string;

  @IsOptional()
  @IsBoolean()
  isFavorite?: boolean;
}

export class ReviewDto {
  @IsUUID()
  vocabularyId!: string;

  /** 1 = Hard, 2 = Good, 3 = Easy. */
  @IsInt()
  @IsIn([1, 2, 3])
  rating!: 1 | 2 | 3;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  dailyGoal?: number;
}

export class QuizResultDto {
  @IsOptional()
  @IsUUID()
  topicId?: string;

  @IsInt()
  @Min(0)
  score!: number;

  @IsInt()
  @Min(1)
  totalQuestions!: number;
}
