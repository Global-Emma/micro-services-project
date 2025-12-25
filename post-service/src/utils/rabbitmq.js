const amqp = require('amqplib');
const logger = require('./postLogger');

let connection = null;
let channel = null;

const EXCHANGE_NAME = 'facebook_event';

async function connectToRabbitMq() {
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: false });

    logger.info('Connected to RabbitMQ successfully');
    return channel;
  } catch (error) {
    logger.error('Error connecting to RabbitMQ:', error);
  }
};

async function publishEvents (routingKey, message) {
  console.log(`Publishing event to RabbitMQ... : ${routingKey}, ${JSON.stringify(message)}`);
  if(!channel){
    await connectToRabbitMq()
  }

  channel.publish(
    EXCHANGE_NAME, 
    routingKey, 
    Buffer.from(JSON.stringify(message)), 
  );
  logger.info(`Published Events to RabbitMq: ${routingKey}, ${JSON.stringify(message)}`);
}

module.exports = { connectToRabbitMq, publishEvents };