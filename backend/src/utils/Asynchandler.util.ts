import type { NextFunction, Request, Response } from "express";
import { ApiError } from "./ApiError.util";

export const AsyncHandler = (reqHandler: Function) => {

    return async (
        req: Request,
        rep: Response,
        next: NextFunction
    ) => {

        try {

            await reqHandler(req, rep)

        } catch (err) {
            // Handle ApiError objects by converting them to proper HTTP responses
            if (err instanceof ApiError) {
                return rep.status(err.statusCode).json({ message: err.message });
            }
            next(err)
        }
    }
}
