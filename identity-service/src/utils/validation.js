const Joi = require('joi');

const validateReg = (data) => {
  const schema = Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    role: Joi.string().min(4)
  })

  return schema.validate(data)
}

const validateLogin = (data) => {
  const schema = Joi.object({
    username: Joi.string().required(),
    password: Joi.string().min(8).required()
  })

  return schema.validate(data)
}

module.exports = {validateReg, validateLogin};