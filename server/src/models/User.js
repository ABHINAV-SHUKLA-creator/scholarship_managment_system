import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';
import { ROLE } from '../config/constants.js';

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true, 
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 3,
        maxlength: 30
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
        minlength: 8,
        select: false, // Exclude password from query results by default
    },
    role: {
        type: String,
        enum: Object.values(ROLE),
        default: ROLE.APPLICANT,
    },
},{timestamps: true});

// Pre-save hook to hash the password before saving
userSchema.pre('save', async function () {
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
userSchema.methods.generateAccessToken = function (){
    return jwt.sign({
        sub: String(this._id),
        role: this.role
    },
    env.ACCESS_SECRET_TOKEN,{
    expiresIn: env.ACCESS_TOKEN_EXPIRY
    })
}

// generate refresh token fun
userSchema.methods.generateRefreshToken = function(){
    return jwt.sign({
    sub: String(this._id)
    },env.REFRESH_SECRET_TOKEN,{
        expiresIn: env.REFRESH_TOKEN_EXPIRY
    })
}

export const User = mongoose.model('User', userSchema);
