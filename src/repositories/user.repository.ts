import { UserModel, type UserRecord } from '../models/user.model';
import type { Page, PageRequest, Role, User, UserWithPassword } from '../types/domain';
import { rethrowDuplicate } from './mongo-errors';

export type NewUser = Pick<UserWithPassword, 'name' | 'email' | 'passwordHash' | 'role'>;

const toUser = (record: UserRecord): User => ({
  id: record._id.toString(),
  name: record.name,
  email: record.email,
  role: record.role,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export class UserRepository {
  async create(data: NewUser): Promise<User> {
    const created = await UserModel.create(data).catch(
      rethrowDuplicate('A user with this email already exists'),
    );
    return toUser(created);
  }

  async findById(id: string): Promise<User | null> {
    const record = await UserModel.findById(id).lean<UserRecord>();
    return record && toUser(record);
  }

  async findByEmailWithPassword(email: string): Promise<UserWithPassword | null> {
    const record = await UserModel.findOne({ email }).select('+passwordHash').lean<UserRecord>();
    return record && { ...toUser(record), passwordHash: record.passwordHash };
  }

  async list({ page, limit }: PageRequest): Promise<Page<User>> {
    const [records, total] = await Promise.all([
      UserModel.find().sort({ _id: 1 }).skip((page - 1) * limit).limit(limit).lean<UserRecord[]>(),
      UserModel.countDocuments(),
    ]);
    return { items: records.map(toUser), total };
  }

  countByRole(role: Role): Promise<number> {
    return UserModel.countDocuments({ role });
  }

  async updateRole(id: string, role: Role): Promise<User | null> {
    const record = await UserModel.findByIdAndUpdate(
      id,
      { role },
      { returnDocument: 'after', runValidators: true },
    ).lean<UserRecord>();
    return record && toUser(record);
  }

  async delete(id: string): Promise<boolean> {
    const { deletedCount } = await UserModel.deleteOne({ _id: id });
    return deletedCount === 1;
  }
}
