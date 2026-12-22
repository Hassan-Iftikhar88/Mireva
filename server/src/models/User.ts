import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    role: { type: String, enum: ['owner', 'staff'], required: true },
  },
  { timestamps: true },
);

export const User = model('User', userSchema);