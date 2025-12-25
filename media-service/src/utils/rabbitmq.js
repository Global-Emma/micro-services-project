const amqp = require('amqplib');
const logger = require('./mediaLogger');

let connection = null;
let channel = null;

const EXCHANGE_NAME = 'facebook_event';

async function connectToRabbitMq (){
  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();

    channel.assertExchange(EXCHANGE_NAME, 'topic', {durable: false});

    logger.info('Connecttion To RabbitMq Successfull')

    return channel
  } catch (error) {
    logger.error('Connection To RabbitMq Failed', error);
  }
};

async function consumeEvents(routingKey, callback) {
  console.log(`Subscribing to event from RabbitMQ... : ${routingKey}`);
  if(!channel){
    await connectToRabbitMq()
  }

  const q = await channel.assertQueue('', {exclusive: true});
  await channel.bindQueue(q.queue, EXCHANGE_NAME, routingKey);
  channel.consume(q.queue, (msg)=> {
      const content = JSON.parse(msg.content.toString());
      logger.info('Event Received in media service:', content);
      callback(content);
      channel.ack(msg)
    
  });

  logger.info(`Subscribed to Event: ${routingKey}`)

}

module.exports = {
  connectToRabbitMq,
  consumeEvents
}