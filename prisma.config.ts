import "dotenv/config";
import { defineConfig, env } from "prisma/config";

const {
  DATABASE_TYPE,
  DATABASE_USER,
  DATABASE_PASSWORD,
  DATABASE_HOST,
  DATABASE_PORT,
  DATABASE_NAME,
} = process.env;


export default defineConfig({
	schema: "prisma/schema.prisma",
	migrations: {
		path: "prisma/migrations",
	},
	datasource: {
    url: `${DATABASE_TYPE}://${DATABASE_USER}:${encodeURIComponent(DATABASE_PASSWORD!)}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}`,
	},
});
