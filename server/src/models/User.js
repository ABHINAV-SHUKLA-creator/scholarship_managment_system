
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true, 
        unique: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        unique: true,
        trim: true,
        match: [/\S+@\S+\.\S+/, 'is invalid'],
    },
    password: {
        type: String,
        required: true,
        minlength: 6,
        select: false, // Exclude password from query results by default
    },
    roles: {
        type: String,
        enum: ['applicant', 'officer', 'admin'],
        default: 'applicant',
    },
},{timestamps: true});

// Pre-save hook to hash the password before saving
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        return ;
    }  
    this.password = await bcrypt.hash(this.password, 12); // In a real application, you would hash the password here 
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password); // In a real application, you would compare the hashed password here
}

// generate access token fun
userSchema.methods.generateAccessToken = async function (userId){
    return jwt.sign({
        user_Id: this._id,
        username: this.username,
        roles: this.roles
    },
    process.env.ACCESS_SECRET_TOKEN,{
    expiresIn:process.env.ACCESS_TOKEN_EXPIRY
    })
}

// generate refresh token fun
userSchema.methods.generateRefreshToken = async function(userId){
    return jwt.sign({
        user_Id: this._id
    },process.env.REFRESH_SECRET_TOKEN,{
        expiresIn: process.env.REFRESH_TOKEN_EXPIRY
    })
}

export const User = mongoose.model('User', userSchema);
