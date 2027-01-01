import { model, Schema, type Types } from 'mongoose';
import { ROLES, type Role } from '../types/domain';

export interface UserRecord {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserRecord>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: 'user', index: true },
  },
  { timestamps: true, versionKey: false },
);

export const UserModel = model<UserRecord>('User', userSchema);
