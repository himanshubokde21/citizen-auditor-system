export const ENV = {
  PORT: parseInt(process.env.PORT || "5000", 10),
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: process.env.DATABASE_URL || "",
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY || "",
  REDIS_URL: process.env.REDIS_URL || "",
  SESSION_SECRET: process.env.SESSION_SECRET || "",

  // BlockChain
  REMIX_BLOCKCHAIN_Adreess: "",
  ALCHEMY_RPC_URL: "",
  META_MASK_PRIVATE_KEY: "",
};
