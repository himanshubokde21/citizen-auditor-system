import { NextFunction } from "express"

export const AsyncHandler = (reqHandler: Function) => {

    return async (
        req: Request,
        rep: Response,
        next: NextFunction
    ) => {

        try {

            await reqHandler(req, rep)

        } catch (err) {

            next(err)
        }
    }
}
