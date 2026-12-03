import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserAvatar1796299861863 implements MigrationInterface {
    name = 'AddUserAvatar1796299861863'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatar_url" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar_url"`);
    }

}
