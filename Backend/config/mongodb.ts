import mongoose from "mongoose"
import dotenv from "dotenv"
dotenv.config()

 const connectDB=mongoose.connection.on("connected",()=>console.log("Database Connected Successfuly"));

await mongoose.connect(process.env.URL as string);
export default connectDB