import mongoose from "mongoose";
import env from "./env.js";

const connect = async () => {
    try {
        const connectionInstance = await mongoose.connect(env.MONGODB_URI)
        console.log(`mongoDB connected : ${connectionInstance.connection.host}`)
    } catch (error) {
        console.error("Error in connecting to database", error)
        process.exit(1)
    }
}
export {connect}
