import mongoose, { Schema, Document } from "mongoose";

export interface ILessonLink {
  title: string;
  url: string;
}

export interface ILesson extends Document {
  courseId: mongoose.Types.ObjectId;
  moduleId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  videoPublicId?: string;
  videoUrl?: string;
  duration: number;
  order: number;
  isPreview: boolean;
  prompts: string[];
  links: ILessonLink[];
}

const lessonLinkSchema = new Schema<ILessonLink>(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
  },
  { _id: false },
);

const lessonSchema = new Schema<ILesson>(
  {
    courseId: { type: Schema.Types.ObjectId, ref: "Course", required: true },
    moduleId: { type: Schema.Types.ObjectId, ref: "Module", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    videoPublicId: { type: String },
    videoUrl: { type: String, trim: true },
    duration: { type: Number, default: 0, min: 0 },
    order: { type: Number, required: true, min: 1 },
    isPreview: { type: Boolean, default: false },
    prompts: {
      type: [{ type: String, trim: true, maxlength: 10000 }],
      default: [],
      validate: {
        validator: (prompts: string[]) => prompts.every((prompt) => prompt.length > 0),
        message: "Prompts cannot be empty",
      },
    },
    links: {
      type: [lessonLinkSchema],
      default: [],
      validate: {
        validator: (links: ILessonLink[]) => links.length <= 20,
        message: "Maximum 20 links allowed",
      },
    },
  },
  { timestamps: true },
);

lessonSchema.index({ moduleId: 1, order: 1 }, { unique: true });

export default mongoose.model<ILesson>("Lesson", lessonSchema);
