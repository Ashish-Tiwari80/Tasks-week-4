import mongoose from 'mongoose';

const listSchema = new mongoose.Schema(
  {
    boardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, required: true },
  },
  { timestamps: true }
);

listSchema.index({ boardId: 1, order: 1 });

export default mongoose.model('List', listSchema);
