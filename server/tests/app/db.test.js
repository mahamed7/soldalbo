const dns = require('dns');
const mongoose = require('mongoose');
const { connectDb, connectionHelp } = require('../../src/config/db');

const SRV = 'mongodb+srv://user:secret@cluster.example.net/sodalbo';
const dnsError = () =>
  Object.assign(new Error('querySrv ECONNREFUSED _mongodb._tcp.cluster.example.net'), {
    code: 'ECONNREFUSED',
    syscall: 'querySrv',
  });

describe('database connection', () => {
  let connect;
  let setServers;
  beforeEach(() => {
    connect = jest.spyOn(mongoose, 'connect');
    setServers = jest.spyOn(dns, 'setServers').mockImplementation(() => {});
    jest.spyOn(mongoose, 'disconnect').mockResolvedValue();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('tries public DNS when the router cannot look up the address', async () => {
    connect.mockRejectedValueOnce(dnsError()).mockResolvedValueOnce(mongoose);
    await connectDb(SRV);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(setServers).toHaveBeenCalledWith(['8.8.8.8', '1.1.1.1']);
  });

  it('does not retry a wrong password', async () => {
    connect.mockRejectedValueOnce(new Error('bad auth : authentication failed'));
    await expect(connectDb(SRV)).rejects.toThrow('bad auth');
    expect(connect).toHaveBeenCalledTimes(1);
    expect(setServers).not.toHaveBeenCalled();
  });

  it('explains the usual causes', () => {
    expect(connectionHelp(dnsError())).toMatch(/address was not found/);
    expect(connectionHelp(new Error('bad auth : authentication failed'))).toMatch(/user name or password/);
    expect(connectionHelp(new Error('connect ECONNREFUSED 127.0.0.1:27017'))).toMatch(/did not answer/);
    expect(connectionHelp(new Error('something else'))).toBe('');
  });
});
