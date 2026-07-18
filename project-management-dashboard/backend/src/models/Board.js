import mongoose from 'mongoose';

export const ROLES = ['viewer', 'editor', 'admin'];

const memberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ROLES, default: 'editor' },
  },
  { _id: false }
);

const boardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true }
);

// fast lookup of "boards I'm a member of"
boardSchema.index({ 'members.userId': 1 });
boardSchema.index({ ownerId: 1 });

export default mongoose.model('Board', boardSchema);
